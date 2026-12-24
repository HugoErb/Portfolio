import certifsData from '../../assets/data/certifs.json';
import projectsData from '../../assets/data/projects.json';
import technosData from '../../assets/data/technos.json';
import { SITE_URL } from '../seo.service';

const HOME_URL = `${SITE_URL}/`;
const PERSON_ID = `${HOME_URL}#person`;
const WEBSITE_ID = `${HOME_URL}#website`;
const PROJECTS_ID = `${HOME_URL}#projects-list`;

const toAbsoluteUrl = (assetPath: string) => assetPath.replace(/^(?:\.\.\/)+/, HOME_URL);

/**
 * Données structurées schema.org de la page d'accueil.
 * Elles ne décrivent que des informations déjà affichées sur la page.
 */
export function buildHomeStructuredData(title: string, description: string): object {
	return {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'WebSite',
				'@id': WEBSITE_ID,
				url: HOME_URL,
				name: 'Hugo Eribon',
				alternateName: 'Portfolio de Hugo Eribon',
				inLanguage: 'fr-FR',
				publisher: { '@id': PERSON_ID },
			},
			{
				'@type': 'ProfilePage',
				'@id': `${HOME_URL}#webpage`,
				url: HOME_URL,
				name: title,
				description,
				inLanguage: 'fr-FR',
				isPartOf: { '@id': WEBSITE_ID },
				mainEntity: { '@id': PERSON_ID },
				hasPart: { '@id': PROJECTS_ID },
			},
			{
				'@type': 'Person',
				'@id': PERSON_ID,
				name: 'Hugo Eribon',
				givenName: 'Hugo',
				familyName: 'Eribon',
				url: HOME_URL,
				description,
				jobTitle: ['Tech Lead', 'Référent IA', 'Ingénieur études et développement'],
				worksFor: { '@type': 'Organization', name: 'Sopra Steria' },
				address: { '@type': 'PostalAddress', addressLocality: 'Pau', postalCode: '64000', addressCountry: 'FR' },
				alumniOf: [
					{ '@type': 'CollegeOrUniversity', name: "Université de Pau et des Pays de l'Adour", alternateName: 'UPPA' },
					{ '@type': 'EducationalOrganization', name: 'Lycée Saint John Perse' },
				],
				hasCredential: certifsData.certifs.map(({ label, link }) => ({
					'@type': 'EducationalOccupationalCredential',
					name: label,
					url: link,
				})),
				knowsAbout: technosData.technos.map(({ label }) => label),
				knowsLanguage: ['fr', 'en'],
				sameAs: ['https://linkedin.com/in/hugo-eribon', 'https://github.com/HugoErb'],
			},
			{
				'@type': 'ItemList',
				'@id': PROJECTS_ID,
				name: 'Mes projets personnels',
				numberOfItems: projectsData.projects.length,
				itemListElement: projectsData.projects.map(({ name, description: projectDescription, imgPath, link }, index) => ({
					'@type': 'ListItem',
					position: index + 1,
					item: {
						'@type': 'CreativeWork',
						name,
						description: projectDescription,
						image: toAbsoluteUrl(imgPath),
						...(link ? { url: link } : {}),
					},
				})),
			},
		],
	};
}
