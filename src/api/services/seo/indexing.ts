import { isPublicRoute } from '#api/services/oidc/routeAccess';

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
 * `/robots.txt`: lets crawlers fetch everything and names the sitemap. Nothing is disallowed on
 * purpose: a crawler never fetches a disallowed URL, so it would never see that URL's `noindex`
 * header, and a URL linked from elsewhere could still be listed by its address alone - for token
 * links (`/vc/…`, `/id/…`, calendar feeds) the address is what must stay out. `robotsHandle`
 * answers every non-indexable path `noindex` instead.
 */
export function robotsTxt({ origin }: { origin: string }): string {
	return ['User-agent: *', 'Allow: /', '', `Sitemap: ${origin}/sitemap.xml`, ''].join('\n');
}
