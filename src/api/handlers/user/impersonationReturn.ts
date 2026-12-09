import type { Cookies } from '@sveltejs/kit';
import { z } from 'zod';
import { deLocalizeUrl } from '#lib/paraglide/runtime';
import { sameSitePath } from '#api/services/sameSitePath';
import { sessionCookieOptions } from '#api/services/oidc/OIDC';

/**
 * The page an impersonation was started from, so that stopping it returns there rather than to
 * the dashboard. Kept in its own httpOnly cookie next to the session (any tab of the browser stops
 * the impersonation), tied to the actor and the subject, so that it is only ever used by the
 * impersonation it was stored for. Dropped whenever a request's session has no impersonation
 * (`forgetReturnPath`): the session ended, the impersonation was revoked or the person logged
 * out, and nobody lands on a page remembered from an earlier one.
 */
export const IMPERSONATION_RETURN_COOKIE = 'impersonation_return';

/**
 * The longest cookie value stored, encoded; browsers keep about 4 KB per cookie. A longer URL is
 * not remembered and the stop returns to the dashboard.
 */
const COOKIE_VALUE_MAX_LENGTH = 3500;

/** The longest `returnTo` the API takes at all. */
export const RETURN_TO_MAX_LENGTH = 8192;

const storedReturn = z.object({
	actor: z.string(),
	subject: z.string(),
	path: z.string()
});

/**
 * Remembers `path` (as the browser had it, path, query and hash) for the impersonation of `subject`
 * by `actor`. A value that is no path on this site is not stored.
 */
export function rememberReturnPath({
	cookies,
	origin,
	actor,
	subject,
	path
}: {
	cookies: Pick<Cookies, 'set' | 'delete'>;
	origin: string;
	actor: string;
	subject: string;
	path: string | null | undefined;
}) {
	const safe = sameSitePath({ path, origin, fallback: '' });
	const value = JSON.stringify({ actor, subject, path: safe });
	if (!safe || encodeURIComponent(value).length > COOKIE_VALUE_MAX_LENGTH) {
		cookies.delete(IMPERSONATION_RETURN_COOKIE, { path: '/' });
		return;
	}
	cookies.set(IMPERSONATION_RETURN_COOKIE, value, sessionCookieOptions());
}

/**
 * The page the impersonation of `subject` by `actor` was started from, and forgets it. Null when
 * none was stored, it was stored for another impersonation, or it is no path on this site (the
 * cookie is the browser's to change, so it is checked again).
 */
export function takeReturnPath({
	cookies,
	origin,
	actor,
	subject
}: {
	cookies: Pick<Cookies, 'get' | 'delete'>;
	origin: string;
	actor: string | undefined;
	subject: string | undefined;
}): string | null {
	const raw = cookies.get(IMPERSONATION_RETURN_COOKIE);
	if (raw === undefined) return null;
	cookies.delete(IMPERSONATION_RETURN_COOKIE, { path: '/' });
	const stored = parseStored(raw);
	if (!stored || !actor || stored.actor !== actor || stored.subject !== subject) return null;
	return sameSitePath({ path: stored.path, origin, fallback: '' }) || null;
}

function parseStored(raw: string) {
	try {
		const parsed = storedReturn.safeParse(JSON.parse(raw));
		return parsed.success ? parsed.data : null;
	} catch {
		return null;
	}
}

/**
 * Forgets a remembered page, for when no impersonation is running any more, however it ended
 * (signed out, session expired, revoked).
 */
export function forgetReturnPath(cookies: Pick<Cookies, 'get' | 'delete'>) {
	if (cookies.get(IMPERSONATION_RETURN_COOKIE) !== undefined) {
		cookies.delete(IMPERSONATION_RETURN_COOKIE, { path: '/' });
	}
}

/** `/dashboard/<id>` and everything below it, capturing `<id>`. */
const CONFERENCE_PATH = /^\/dashboard\/([^/]+)(?:\/|$)/;

/**
 * The conference a path on this site is inside of (`/dashboard/<conferenceId>/…`, with or without
 * a locale prefix), or null. Says nothing about whether the conference exists.
 */
export function conferenceIdInPath({
	path,
	origin
}: {
	path: string | null | undefined;
	origin: string;
}): string | null {
	const safe = sameSitePath({ path, origin, fallback: '' });
	if (!safe) return null;
	const match = CONFERENCE_PATH.exec(deLocalizeUrl(new URL(safe, origin)).pathname);
	if (!match) return null;
	try {
		return decodeURIComponent(match[1]);
	} catch {
		// an incomplete escape or invalid UTF-8 names no conference
		return null;
	}
}
