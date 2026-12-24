import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export const SITE_URL = 'https://hugoeribon.fr';

interface PageSeo {
	title: string;
	description: string;
	/** Description des aperçus de partage, si elle diffère de la méta-description. */
	socialDescription?: string;
	/** Chemin canonique de la page. Sans chemin, la page n'est pas indexée. */
	path?: string;
	structuredData?: object;
}

@Injectable({ providedIn: 'root' })
export class SeoService {
	private readonly document = inject(DOCUMENT);
	private readonly meta = inject(Meta);
	private readonly title = inject(Title);

	/**
	 * Met à jour le titre, les métadonnées, l'URL canonique et les données structurées de la page.
	 */
	setPage({ title, description, socialDescription, path, structuredData }: PageSeo): void {
		this.title.setTitle(title);
		this.meta.updateTag({ name: 'description', content: description });
		this.meta.updateTag({ name: 'robots', content: path ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex, follow' });
		this.meta.updateTag({ property: 'og:title', content: title });
		this.meta.updateTag({ property: 'og:description', content: socialDescription ?? description });

		this.setCanonicalUrl(path ? SITE_URL + path : null);
		this.setStructuredData(structuredData);
	}

	private setCanonicalUrl(url: string | null): void {
		let link = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
		if (!url) {
			link?.remove();
			this.meta.removeTag('property="og:url"');
			return;
		}

		if (!link) {
			link = this.document.createElement('link');
			link.setAttribute('rel', 'canonical');
			this.document.head.appendChild(link);
		}
		link.setAttribute('href', url);
		this.meta.updateTag({ property: 'og:url', content: url });
	}

	private setStructuredData(data?: object): void {
		const id = 'structured-data';
		this.document.getElementById(id)?.remove();
		if (!data) return;

		const script = this.document.createElement('script');
		script.id = id;
		script.setAttribute('type', 'application/ld+json');
		script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
		this.document.head.appendChild(script);
	}
}
