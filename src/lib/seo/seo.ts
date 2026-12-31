import { webAddressOf } from '#lib/schemata/webAddress';
import {
	baseLocale,
	deLocalizeUrl,
	locales,
	localizeUrl,
	type Locale
} from '#lib/paraglide/runtime';

/** The product's name as the brand writes it, the last part of every page title. */
export const SITE_NAME = 'MUNify DELEGATOR';

/** The association behind the app and its conferences, for structured data. */
export const ORGANIZATION = {
	'@type': 'Organization',
	name: 'Deutsche Model United Nations e.V.',
	alternateName: 'DMUN',
	url: 'https://dmun.de'
} as const;

/** `<page> – MUNify DELEGATOR`, or the name alone; `[dev]` in front under `vite dev`. */
export function pageTitle({ title, dev = false }: { title?: string; dev?: boolean }): string {
	return `${dev ? '[dev] ' : ''}${title ? `${title} – ` : ''}${SITE_NAME}`;
}

/** Open Graph writes locales as `de_DE`. */
const OG_LOCALES: Record<Locale, string> = { de: 'de_DE', en: 'en_GB' };

export type LocaleLinks = {
	/** The URL search engines should index for this page */
	canonical: string;
	/** One URL per locale, for `<link rel="alternate" hreflang>`; empty when not offered */
	alternates: { hreflang: string; href: string }[];
	/** The base locale's URL, for `hreflang="x-default"` */
	xDefault: string;
	ogLocale: string;
	ogLocaleAlternates: string[];
};

/**
 * Canonical and alternate URLs of a page, without query and fragment. A page shown in a locale it
 * has no text in (the manual falls back to German) names the locale whose text it shows as
 * canonical (`contentLocale`) and offers no alternates: it would be a copy of that page.
 */
export function localeLinks({
	url,
	locale,
	contentLocale = locale
}: {
	/** The page's URL; only its `href` is read (SvelteKit's `page.url` is a read-only variant) */
	url: Pick<URL, 'href'>;
	locale: Locale;
	contentLocale?: Locale;
}): LocaleLinks {
	const bare = new URL(url.href);
	bare.search = '';
	bare.hash = '';
	const neutral = deLocalizeUrl(bare);
	const urlIn = (l: Locale) => localizeUrl(neutral, { locale: l }).href;
	const translated = contentLocale === locale;
	return {
		canonical: urlIn(contentLocale),
		alternates: translated ? locales.map((l) => ({ hreflang: l, href: urlIn(l) })) : [],
		xDefault: urlIn(baseLocale),
		ogLocale: OG_LOCALES[contentLocale],
		ogLocaleAlternates: translated
			? locales.filter((l) => l !== locale).map((l) => OG_LOCALES[l])
			: []
	};
}

/**
 * A JSON-LD object as the contents of a `<script type="application/ld+json">`: `<` escaped, so no
 * text in it (a conference title) can close the script element.
 */
export function jsonLdScript(data: object): string {
	const json = JSON.stringify(data).replace(/</g, '\\u003c');
	return `<script type="application/ld+json">${json}</script>`;
}

/** The home page: the app as a web site of DMUN. */
export function siteJsonLd({ origin, description }: { origin: string; description: string }) {
	return {
		'@context': 'https://schema.org',
		'@type': 'WebSite',
		name: SITE_NAME,
		url: `${origin}/`,
		description,
		publisher: ORGANIZATION
	};
}

export type PublicConference = {
	title: string;
	longTitle?: string | null;
	location?: string | null;
	website?: string | null;
	startConference: Date;
	endConference: Date;
	applicationDeadline: Date;
	state: string;
	feeAmount?: number | null;
	currency?: string | null;
};

/**
 * A conference as a schema.org `Event`: what search engines show as an event with its dates and
 * place. While registration is open, the application is its offer, valid until the deadline.
 */
export function conferenceEventJsonLd({
	conference,
	url,
	description
}: {
	conference: PublicConference;
	url: string;
	description: string;
}) {
	const { longTitle, title, location, website, feeAmount, currency } = conference;
	const sameAs = webAddressOf(website);
	const registrationOpen = conference.state === 'PARTICIPANT_REGISTRATION';
	return {
		'@context': 'https://schema.org',
		'@type': 'Event',
		name: longTitle || title,
		...(longTitle && longTitle !== title ? { alternateName: title } : {}),
		description,
		url,
		...(sameAs ? { sameAs } : {}),
		startDate: conference.startConference.toISOString(),
		endDate: conference.endConference.toISOString(),
		eventStatus: 'https://schema.org/EventScheduled',
		eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
		...(location ? { location: { '@type': 'Place', name: location, address: location } } : {}),
		organizer: ORGANIZATION,
		...(registrationOpen
			? {
					offers: {
						'@type': 'Offer',
						url,
						availability: 'https://schema.org/InStock',
						validThrough: conference.applicationDeadline.toISOString(),
						...(feeAmount != null ? { price: feeAmount, priceCurrency: currency || 'EUR' } : {})
					}
				}
			: {})
	};
}
