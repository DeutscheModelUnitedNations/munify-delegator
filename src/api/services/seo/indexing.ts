import { isPublicRoute } from '#api/services/oidc/routeAccess';
import { baseLocale, locales } from '#lib/paraglide/runtime';

/**
 * What search engines may index (`docs/architecture/seo.md`): the home page, the manual, the
 * conference selector and each conference's public page and seat overview. Everything else either
 * needs a session, carries a token in its path (certificates, signed codes, calendar feeds) or is
 * an API, and is answered with `X-Robots-Tag: noindex` by `robotsHandle` in `hooks.server.ts`.
 */
const INDEXABLE_PATHS = new Set(['/', '/dashboard', '/docs']);

/** Pages at `/dashboard/<page>` that are no conference, though `isPublicRoute` lets them through. */
const DASHBOARD_TOOL_PAGES = new Set(['create', 'chase-link']);

/** Whether a route path (without the locale prefix, see `routePath`) may be indexed. */
export function isIndexablePath(path: string): boolean {
	const trimmed = path.length > 1 ? path.replace(/\/+$/, '') : path;
	if (INDEXABLE_PATHS.has(trimmed) || trimmed.startsWith('/docs/')) return true;
	if (!isPublicRoute(trimmed)) return false;
	const page = trimmed.split('/')[2];
	return !!page && !DASHBOARD_TOOL_PAGES.has(page);
}

/**
 * Paths crawlers should not even fetch: APIs, sign-in and account pages, and every page whose path
 * carries a token or code. Conference pages below `/dashboard/<id>/` need a session and are kept
 * out by the `noindex` header instead (robots.txt cannot tell a conference id from a page name).
 */
const DISALLOWED_PREFIXES = [
	'/api/',
	'/mcp',
	'/auth/',
	'/login',
	'/registration',
	'/my-account',
	'/team-tender',
	'/tt',
	'/vc/',
	'/validateCertificate/',
	'/id/',
	'/ID/',
	'/calendar/',
	'/unsubscribe',
	'/schemata/'
];

/** Locale prefixes of the `url` strategy: none for the base locale, `/en` for English. */
const LOCALE_PREFIXES = [
	'',
	...locales.filter((locale) => locale !== baseLocale).map((l) => `/${l}`)
];

/** `/robots.txt`, pointing at the sitemap on the app's own origin. */
export function robotsTxt({ origin }: { origin: string }): string {
	const disallowed = LOCALE_PREFIXES.flatMap((prefix) =>
		DISALLOWED_PREFIXES.map((path) => `Disallow: ${prefix}${path}`)
	);
	return ['User-agent: *', ...disallowed, '', `Sitemap: ${origin}/sitemap.xml`, ''].join('\n');
}
