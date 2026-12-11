import { baseLocale, locales, localizeUrl, type Locale } from '#lib/paraglide/runtime';

/** One page of the sitemap, by its route path (without locale prefix). */
export type SitemapPage = {
	path: string;
	/** The locales the page has its own text in; each gets a URL, linked to the others */
	locales: readonly Locale[];
	lastModified?: Date;
};

const escapeXml = (text: string) =>
	text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const urlIn = ({ origin, path, locale }: { origin: string; path: string; locale: Locale }) =>
	localizeUrl(new URL(path, origin), { locale }).href;

/**
 * `/sitemap.xml`: every page once per locale it is written in, each naming its translations
 * (`xhtml:link`, Google's way of declaring `hreflang` in a sitemap) and the base locale as
 * `x-default`.
 */
export function sitemapXml({ origin, pages }: { origin: string; pages: SitemapPage[] }): string {
	const urls = pages.flatMap((page) =>
		page.locales.map((locale) => {
			const alternates =
				page.locales.length > 1
					? [
							...page.locales.map(
								(l) =>
									`<xhtml:link rel="alternate" hreflang="${l}" href="${escapeXml(urlIn({ origin, path: page.path, locale: l }))}"/>`
							),
							`<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(urlIn({ origin, path: page.path, locale: page.locales.includes(baseLocale) ? baseLocale : page.locales[0] }))}"/>`
						]
					: [];
			const lastmod = page.lastModified
				? [`<lastmod>${page.lastModified.toISOString()}</lastmod>`]
				: [];
			return [
				'<url>',
				`<loc>${escapeXml(urlIn({ origin, path: page.path, locale }))}</loc>`,
				...lastmod,
				...alternates,
				'</url>'
			].join('');
		})
	);
	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
		...urls,
		'</urlset>',
		''
	].join('\n');
}

/**
 * The manual's pages with the locales each is written in: a page missing in a locale is served
 * in German there (`loadDoc`), a copy no sitemap should list. Category overviews have no markdown
 * and exist in every locale.
 */
export function manualPages({
	pageSlugs,
	categorySlugs,
	sources
}: {
	pageSlugs: readonly string[];
	categorySlugs: readonly string[];
	sources: Record<string, unknown>;
}): SitemapPage[] {
	const pages = pageSlugs.map((slug) => ({
		path: `/docs/${slug}`,
		locales: locales.filter((locale) => `/docs/${locale}/${slug}.md` in sources)
	}));
	const categories = categorySlugs.map((slug) => ({ path: `/docs/${slug}`, locales }));
	return [...pages, ...categories].filter((page) => page.locales.length > 0);
}

/** A public conference's two indexable pages: its overview and its seats. */
export function conferencePages({
	id,
	updatedAt
}: {
	id: string;
	updatedAt: Date | null;
}): SitemapPage[] {
	const lastModified = updatedAt ?? undefined;
	return [
		{ path: `/dashboard/${id}`, locales, lastModified },
		{ path: `/dashboard/${id}/seats`, locales, lastModified }
	];
}
