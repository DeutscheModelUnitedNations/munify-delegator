import { redirect, type RequestEvent } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { baseLocale, locales } from '#lib/paraglide/runtime';
import { routePath, sessionCookieOptions } from '#api/services/oidc/OIDC';
import { KIOSK_COOKIE, KIOSK_PATH, kioskAllowsPath } from '#lib/kiosk/kiosk';
import { kioskDeviceOf } from './kioskSessionService';
import { sessionIdOfToken } from './kioskToken';

/**
 * How long a device keeps the kiosk cookie: long beyond any session, so a reloaded or restarted
 * browser stays in kiosk mode (and never falls back to the account signed in on it) until a team
 * member leaves it (`/kiosk/exit`). Whether the session still runs is the table's to say.
 */
const KIOSK_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export function kioskCookieOptions() {
	return { ...sessionCookieOptions(), maxAge: KIOSK_COOKIE_MAX_AGE };
}

/** The locale prefix of a path (`/en`), empty for the base locale. */
function localePrefixOf(pathname: string) {
	const locale = locales.find(
		(code) => code !== baseLocale && (pathname === `/${code}` || pathname.startsWith(`/${code}/`))
	);
	return locale ? `/${locale}` : '';
}

/** What a device in kiosk mode gets for a path outside kiosk mode: the kiosk page, or a refusal. */
function outsideKiosk(event: RequestEvent): never | Response {
	if (event.request.method === 'GET' || event.request.method === 'HEAD')
		redirect(303, `${localePrefixOf(event.url.pathname)}${KIOSK_PATH}`);
	return new Response('Not available in kiosk mode', { status: 403 });
}

/** The session a device's cookie names; undefined (and the cookie dropped) for none. */
async function deviceOfCookie(event: RequestEvent) {
	const token = event.cookies.get(KIOSK_COOKIE);
	if (!token) return undefined;
	const sessionId = sessionIdOfToken({ kind: 'device', token });
	const device = sessionId ? await kioskDeviceOf(sessionId) : undefined;
	if (!device) event.cookies.delete(KIOSK_COOKIE, { path: '/' });
	return device;
}

/**
 * Kiosk mode (`docs/architecture/documents.md`, "Kiosk mode"): a device holding a kiosk session's
 * cookie gets the session on `locals.kiosk`, which makes every request act as the person it was
 * handed to (`#api/context`), and opens nothing but the kiosk pages and the API; every other page
 * sends it to the kiosk page. Runs before the OIDC handle, so a team member's own device in kiosk
 * mode never reaches their account's pages. A cookie naming no session is dropped.
 */
export const kioskHandle: Handle = async ({ event, resolve }) => {
	const device = await deviceOfCookie(event);
	if (!device) return resolve(event);
	event.locals.kiosk = device;
	return kioskAllowsPath(routePath(event.url)) ? resolve(event) : outsideKiosk(event);
};
