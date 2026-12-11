import { deLocalizeUrl } from '#lib/paraglide/runtime';

/**
 * Everything behind the `(authenticated)` route group, except the conference selector at
 * `/dashboard` itself: matched by prefix, so the trailing slash leaves it public. `/login` exists
 * to start the sign-in from there and send the visitor back.
 */
const AUTHENTICATED_ROUTE_PREFIXES = [
	'/dashboard/',
	'/registration',
	'/my-account',
	'/team-tender',
	'/login'
];

/** Pages under `/dashboard/` that need a login although they look like a conference id. */
const LOGIN_ONLY_DASHBOARD_PAGES = [
	'seed',
	'conference-request',
	'slack-workspaces',
	'conference-series'
];

/** `/dashboard/<page>` or `/dashboard/<page>/seats`, capturing `<page>`. */
const DASHBOARD_PAGE_PATH = /^\/dashboard\/([^/]+)(?:\/seats)?\/?$/;

/**
 * The path SvelteKit routes a URL to: without the locale prefix Paraglide's `url` strategy puts on
 * non-default locales (`/en/dashboard/…`, rerouted by `src/hooks.ts`). `event.url` keeps the
 * prefix, so everything that decides by path has to look at this instead - otherwise an English
 * URL would never match a route guard written for the German one.
 */
export function routePath(url: URL): string {
	return deLocalizeUrl(url).pathname;
}

/** Whether a route path (see `routePath`) needs a session, before `isPublicRoute` is applied. */
export function isAuthenticatedPath(path: string): boolean {
	return AUTHENTICATED_ROUTE_PREFIXES.some((prefix) => path.startsWith(prefix));
}

/**
 * A conference's own dashboard page and its seat overview are public: they show what is public
 * about the conference to visitors who are not signed in (and what they would have to do to take
 * part). Everything below it - and the pages that merely sit next to the conference ids - needs a
 * session. The library only matches routes by prefix, so the hooks use this to let the visitor
 * through where the library would redirect. Takes a route path (see `routePath`).
 */
export function isPublicRoute(path: string): boolean {
	const dashboardPage = DASHBOARD_PAGE_PATH.exec(path)?.[1];
	return !!dashboardPage && !LOGIN_ONLY_DASHBOARD_PAGES.includes(dashboardPage);
}
