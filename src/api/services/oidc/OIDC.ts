import { building, dev } from '$app/env';
import { makeOIDC } from '@m1212e/sveltekit-oidc';
import { isRedirect, redirect, type RequestEvent } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { OIDC_CLIENT_SECRET, OIDC_RESOURCE, OIDC_ROLE_CLAIM, OIDC_SCOPES } from '$app/env/private';
import { PUBLIC_OIDC_AUTHORITY, PUBLIC_OIDC_CLIENT_ID } from '$app/env/public';
import { providerClaims } from '../account/providerClaims';
import { upsertSelfFromClaims } from '../account/upsertSelf';
import { userInfoClaims } from './userInfoClaims';
import { deLocalizeUrl } from '#lib/paraglide/runtime';
import { logger } from '#lib/logger';
import { retryAtStartup } from './retryAtStartup';
import { isMcpEndpoint } from '#api/mcp/auth';

/**
 * How long the session cookies live, the library's default made explicit so
 * `sessionCookieOptions` can match it.
 */
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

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
	'document-templates',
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
function isAuthenticatedPath(path: string): boolean {
	return AUTHENTICATED_ROUTE_PREFIXES.some((prefix) => path.startsWith(prefix));
}

/**
 * A conference's own dashboard page and its seat overview are public: they show what is public
 * about the conference to visitors who are not signed in (and what they would have to do to take
 * part). Everything below it - and the pages that merely sit next to the conference ids - needs a
 * session. The library only matches routes by prefix, so the hooks use this to let the visitor
 * through where the library would redirect. Takes a route path (see `routePath`).
 */
function isPublicRoute(path: string): boolean {
	const dashboardPage = DASHBOARD_PAGE_PATH.exec(path)?.[1];
	return !!dashboardPage && !LOGIN_ONLY_DASHBOARD_PAGES.includes(dashboardPage);
}

/**
 * A provider on this machine (oidc-mock under `vite dev` or `vite preview`). Only it is trusted
 * over plain HTTP, which is what lets the e2e suite run against a production build.
 */
function isLoopbackIssuer(issuer: string): boolean {
	const { protocol, hostname } = new URL(issuer);
	return protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(hostname);
}

/**
 * Whether the provider is run for development: `vite dev`, or a provider on this machine. The
 * library then accepts it over plain HTTP and sets its cookies without `Secure`.
 */
function isDevelopment(): boolean {
	return dev || isLoopbackIssuer(PUBLIC_OIDC_AUTHORITY);
}

/**
 * The attributes the library sets on its session cookies, for the one place the app writes one
 * itself: a rotated refresh token (`actorToken.ts`).
 */
export function sessionCookieOptions() {
	return {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !isDevelopment(),
		maxAge: SESSION_MAX_AGE
	} as const;
}

/**
 * The OIDC flow, owned by the library rather than by route loads.
 *
 * Its `handle` hook protects `authenticatedRoutes`, serves both callback routes and puts the
 * validated session on `event.locals.oidc`, which is where `#api/context` reads it. The callback
 * routes keep the paths they had, so an identity provider's client configuration does not have to
 * change.
 */
export const OIDC = !building
	? await retryAtStartup({
			// makeOIDC fetches the provider's discovery document; see retryAtStartup.
			attempt: () => makeOIDC(oidcOptions()),
			onRetry: ({ error, attemptsLeft }) =>
				logger.warn('The identity provider is not reachable yet, retrying', {
					err: error,
					attemptsLeft
				})
		})
	: // TYPE-SAFETY-EXCEPTION: nothing may connect to the provider during `vite build`, and nothing
		// uses `OIDC` there either
		({} as Awaited<ReturnType<typeof makeOIDC>>);

/** How long a sign-in may take before its PKCE cookies expire; the library's own value. */
const FLOW_COOKIE_MAX_AGE = 60 * 5;

/**
 * Starts a sign-in on the provider's "forgot password" screen, `email` filled in (Logto's
 * `first_screen=reset_password` and `login_hint`). The link mailed where the team cannot set a
 * temporary password (`#api/handlers/accountManagement`). Back from it, the person is signed in
 * like after any sign-in, with the library's own callback.
 */
export async function redirectToPasswordReset({
	event,
	email
}: {
	event: RequestEvent;
	email: string | undefined;
}): Promise<never> {
	const { authorizationUrl, codeVerifier, state } = await OIDC.core.startSignin({
		redirectUri: `${event.url.origin}/auth/login-callback`,
		returnTo: '/dashboard',
		scope: OIDC_SCOPES
	});
	authorizationUrl.searchParams.set('first_screen', 'reset_password');
	if (email) authorizationUrl.searchParams.set('login_hint', email);
	const flowCookie = { ...sessionCookieOptions(), maxAge: FLOW_COOKIE_MAX_AGE };
	event.cookies.set(OIDC.cookieNames.codeVerifier, codeVerifier, flowCookie);
	event.cookies.set(OIDC.cookieNames.state, state, flowCookie);
	redirect(302, authorizationUrl, { external: [authorizationUrl.origin] });
}

function oidcOptions(): Parameters<typeof makeOIDC>[0] {
	return {
		development: isDevelopment(),
		issuer: PUBLIC_OIDC_AUTHORITY,
		clientId: PUBLIC_OIDC_CLIENT_ID,
		clientSecret: OIDC_CLIENT_SECRET,
		scope: OIDC_SCOPES,
		// Logto issues a refresh token for `offline_access` only with this (OIDC Core §11); without
		// one, sessions cannot refresh and impersonation has no actor token (`actorToken.ts`)
		prompt: 'consent',
		resource: OIDC_RESOURCE,
		sessionMaxAge: SESSION_MAX_AGE,
		loginCallbackRoute: '/auth/login-callback',
		logoutCallbackRoute: '/auth/logout-callback',
		// A function rather than the list: the library would match the list against the
		// localized `url.pathname`, which the guard has to see without its locale prefix.
		authenticatedRoutes: (url) => isAuthenticatedPath(routePath(url)),
		logoutPath: '/',
		allowBearerToken: true,
		logLevel: dev ? 'info' : 'warn',
		userLoggedInSuccessfully: async ({ user }, { returnTo }) => {
			await upsertSelfFromClaims({ claims: providerClaims.parse(user), returnTo });
		}
	};
}

/**
 * The OIDC handle, except that a public page (see `isPublicRoute`) is served without a session
 * instead of redirecting to the provider. A visitor who is signed in still gets their session on
 * `event.locals.oidc`. The MCP endpoint is passed by: it reads no session and checks its bearer
 * tokens itself (`isMcpEndpoint`).
 */
export const oidcHandle: Handle = async (input) => {
	const path = routePath(input.event.url);
	if (isMcpEndpoint(path)) return input.resolve(input.event);
	if (!isPublicRoute(path)) {
		return OIDC.handle(input);
	}
	try {
		return await OIDC.handle(input);
	} catch (error) {
		if (isRedirect(error)) {
			return input.resolve(input.event);
		}
		throw error;
	}
};

/**
 * Asks the provider's userinfo endpoint for the roles claim when neither token carries it, for the
 * session and, while impersonating, the impersonator's own (`rolesOfSession` reads both). Cached
 * per access token, so this is one request per token, not per page.
 */
export const userInfoHandle: Handle = async ({ event, resolve }) => {
	const claim = OIDC_ROLE_CLAIM;
	const session = event.locals.oidc;
	if (claim && session) {
		const sessions = session.impersonator ? [session, session.impersonator] : [session];
		await Promise.all(
			sessions.map((s) =>
				userInfoClaims.load({
					session: s,
					claim,
					fetchUserInfo: (accessToken, sub) =>
						OIDC.core.fetchUserInfoFromIssuer({ accessToken, expectedSubject: sub })
				})
			)
		);
	}
	return resolve(event);
};
