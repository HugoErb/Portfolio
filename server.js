const crypto = require('crypto');
const express = require('express');
const path = require('path');
const { rateLimit } = require('express-rate-limit');
const { Resend } = require('resend');

// Charge les secrets du .env, sans remplacer les variables déjà définies par PM2.
try {
    process.loadEnvFile(path.join(__dirname, '.env'));
} catch (error) {
    if (error.code !== 'ENOENT') throw error;
}

const PORT = process.env.PORT || 3002;
const isProduction = process.env.NODE_ENV === 'production';
const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://hugoeribon.fr').replace(/\/$/, '');
const WWW_HOSTNAME = `www.${new URL(SITE_ORIGIN).hostname}`;
const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (isProduction) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
});

// Une seule adresse par page : domaine sans www, sans « / » final, sans /home ni index.html.
app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const isWww = isProduction && req.hostname === WWW_HOSTNAME;
    let pagePath = req.path.replace(/\/index(?:\.csr)?\.html$/, '/').replace(/\/+$/, '') || '/';
    if (pagePath === '/home') pagePath = '/';
    if (!isWww && pagePath === req.path) return next();

    const queryIndex = req.originalUrl.indexOf('?');
    const query = queryIndex === -1 ? '' : req.originalUrl.slice(queryIndex);
    return res.redirect(301, `${isProduction ? SITE_ORIGIN : ''}${pagePath}${query}`);
});

const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Trop de demandes. Réessayez dans quelques minutes.' },
});

const isString = (value) => typeof value === 'string';
const clean = (value) => value.trim().replace(/\r?\n/g, ' ');
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
const formatFrenchPhone = (phone) => {
    const digits = phone.replace(/\D/g, '');
    return /^0[1-9]\d{8}$/.test(digits) ? digits.match(/\d{2}/g).join(' ') : null;
};
const getAllowedOrigin = (req) => `${isProduction ? 'https' : req.protocol}://${req.get('host')}`;

app.post('/api/contact', express.json({ limit: '10kb', type: 'application/json' }), contactLimiter, async (req, res) => {
    const origin = req.get('origin');
    const allowedOrigin = isProduction ? SITE_ORIGIN : getAllowedOrigin(req);
    if (!allowedOrigin) return res.status(503).json({ message: 'Le formulaire est momentanément indisponible.' });
    if (!origin || origin !== allowedOrigin.replace(/\/$/, '')) return res.status(403).json({ message: 'Requête non autorisée.' });

    const { name, email, phone, message, website } = req.body ?? {};
    if (!isString(name) || !isString(email) || !isString(message) || (phone !== undefined && !isString(phone)) || (website !== undefined && !isString(website))) {
        return res.status(400).json({ message: 'Les informations envoyées sont invalides.' });
    }

    const senderName = clean(name);
    const senderEmail = clean(email).toLowerCase();
    const rawPhone = phone ? clean(phone) : '';
    const senderPhone = rawPhone ? formatFrenchPhone(rawPhone) : '';
    const senderMessage = message.trim();
    if (!senderName || senderName.length > 100 || !isValidEmail(senderEmail) || (rawPhone && (!/^[0-9(). -]*$/.test(rawPhone) || !senderPhone)) || senderMessage.length < 10 || senderMessage.length > 5000) {
        return res.status(400).json({ message: 'Vérifiez les informations du formulaire.' });
    }

    // Champ invisible : une soumission automatique reçoit une réponse neutre sans envoyer d’e-mail.
    if (website?.trim()) return res.status(202).json({ message: 'Votre message a bien été envoyé.' });

    const { RESEND_API_KEY, SENDER_EMAIL, ADMIN_EMAIL } = process.env;
    if (!RESEND_API_KEY || !SENDER_EMAIL || !ADMIN_EMAIL) {
        console.error('Configuration Resend incomplète.');
        return res.status(503).json({ message: 'Le formulaire est momentanément indisponible.' });
    }

    try {
        const resend = new Resend(RESEND_API_KEY);
        const { error: contactEmailError } = await resend.emails.send({
            from: SENDER_EMAIL,
            to: [ADMIN_EMAIL],
            replyTo: senderEmail,
            subject: `Nouveau message de ${senderName}`,
            text: `Nom : ${senderName}\nE-mail : ${senderEmail}${senderPhone ? `\nTéléphone : ${senderPhone}` : ''}\n\nMessage :\n${senderMessage}`,
            headers: { 'X-Entity-Ref-ID': crypto.randomUUID() },
        });

        if (contactEmailError) {
            console.error('Échec Resend :', contactEmailError.name ?? 'erreur inconnue');
            return res.status(502).json({ message: 'L’envoi du message a échoué. Réessayez plus tard.' });
        }

        void resend.emails.send({
            from: SENDER_EMAIL,
            to: [senderEmail],
            replyTo: ADMIN_EMAIL,
            subject: 'Votre message a bien été reçu',
            text: `Bonjour ${senderName},\n\nJ’ai bien reçu votre message et vous remercie de m’avoir contacté. Je vais l’étudier et reviendrai vers vous dans les meilleurs délais.\n\nEn attendant, vous pouvez découvrir mon travail :\n- Portfolio : https://hugoeribon.fr/\n- LinkedIn : https://linkedin.com/in/hugo-eribon\n- GitHub : https://github.com/HugoErb\n\nCordialement,\nHugo Eribon`,
            headers: { 'X-Entity-Ref-ID': crypto.randomUUID() },
        }).then(({ error: acknowledgementError }) => {
            if (acknowledgementError) {
                console.error('Échec de l’accusé de réception Resend :', acknowledgementError.name ?? 'erreur inconnue');
            }
        }).catch((error) => {
            console.error('Erreur lors de l’envoi de l’accusé de réception :', error instanceof Error ? error.message : 'erreur inconnue');
        });
        return res.status(202).json({ message: 'Votre message a bien été envoyé.' });
    } catch (error) {
        console.error('Erreur lors de l’envoi du message :', error instanceof Error ? error.message : 'erreur inconnue');
        return res.status(502).json({ message: 'L’envoi du message a échoué. Réessayez plus tard.' });
    }
});

if (process.env.NODE_ENV !== 'dev') {
    const distDir = path.join(__dirname, 'dist', 'browser');
    const sendPage = (page) => (req, res) => {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(path.join(distDir, page, 'index.html'));
    };
    app.get('/', sendPage(''));
    app.get('/legal-information', sendPage('legal-information'));
    app.use(express.static(distDir, { redirect: false, setHeaders: (res, filePath) => {
        if (/-[A-Z0-9]{8}\.(?:js|css)$/.test(filePath)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        // Noms de fichiers sans empreinte : renommer une image ou une police pour forcer sa mise à jour.
        else if (filePath.endsWith('.woff2')) res.setHeader('Cache-Control', 'public, max-age=31536000');
        else if (/\.(?:webp|png|ico)$/.test(filePath)) res.setHeader('Cache-Control', 'public, max-age=2592000');
    }}));
    app.get('/{*splat}', (req, res) => {
        res.setHeader('Cache-Control', 'no-cache');
        res.status(404).sendFile(path.join(distDir, 'index.csr.html'));
    });
}

// Uniquement en local : nginx est le seul point d’entrée.
app.listen(PORT, '127.0.0.1', () => console.log(`Server running on port ${PORT}`));
