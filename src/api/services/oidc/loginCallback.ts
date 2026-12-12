import { isHttpError, redirect, type Cookies } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { logger } from '#lib/logger';

/**
 * `/login`: the dashboard for someone signed in, a fresh sign-in (back to the dashboard) for
 * anyone else.
 */
const SIGN_IN_PATH = '/login';

/**
 * What to do with a request to the login callback, before the library resolves it:
 *
 * - `providerError`: the provider sent an OAuth error (`?error=access_denied`) instead of a code;
 *   the auth error page explains it.
 * - `resolve`: the flow cookies of a sign-in are there, the library redeems the code.
 * - `signIn`: no sign-in is waiting for this callback, but the person is signed in (the callback
 *   reloaded, opened from the history or a second tab after it was redeemed) or the URL is no
 *   complete callback at all (no `state`, #629). `/login` sends them on to the dashboard or starts
 *   a fresh sign-in, whose callback carries a `state` - so this cannot loop.
 * - `lostFlow`: a real callback whose flow cookies are gone (expired after five minutes, another
 *   browser, blocked cookies). Starting over automatically could loop where cookies are blocked.
 */
export type LoginCallbackDecision =
	| { kind: 'providerError'; error: string }
	| { kind: 'resolve' }
	| { kind: 'signIn' }
	| { kind: 'lostFlow' };

export function decideLoginCallback({
	params,
	hasFlowCookies,
	hasSession
}: {
	params: URLSearchParams;
	hasFlowCookies: boolean;
	hasSession: boolean;
}): LoginCallbackDecision {
	const providerError = params.get('error');
	if (providerError) return { kind: 'providerError', error: providerError };
	if (hasFlowCookies) return { kind: 'resolve' };
	if (hasSession || !params.has('state')) return { kind: 'signIn' };
	return { kind: 'lostFlow' };
}

/** `/auth/error` for an error type (`authErrors.ts` shows unknown ones generically). */
export function authErrorPath(type: string): string {
	return `/auth/error?${new URLSearchParams({ type })}`;
}

/** The library's cookie names this module reads. */
type CallbackCookieNames = {
	codeVerifier: string;
	state: string;
	accessToken: string;
	idToken: string;
	refreshToken: string;
};

/**
 * Serves the login callback around the library's own handling (`OIDC.handle`), which answers
 * every callback it cannot redeem with a bare 400 page: a missing flow cookie, a code redeemed
 * twice or expired (`invalid_grant`, #610), a provider error. Here the person lands on the
 * dashboard (through `/login`) or on the auth error page instead (`decideLoginCallback`). The library has logged the
 * failure itself (`warn`); none of these is a fault someone must look at.
 */
export async function handleLoginCallback({
	input,
	cookieNames,
	handle
}: {
	input: Parameters<Handle>[0];
	cookieNames: CallbackCookieNames;
	handle: Handle;
}): Promise<Response> {
	const { cookies, url } = input.event;
	const decision = decideLoginCallback({
		params: url.searchParams,
		hasFlowCookies: !!cookies.get(cookieNames.codeVerifier) && !!cookies.get(cookieNames.state),
		hasSession: [cookieNames.accessToken, cookieNames.idToken, cookieNames.refreshToken].some(
			(name) => !!cookies.get(name)
		)
	});
	if (decision.kind === 'providerError') {
		deleteFlowCookies({ cookies, cookieNames });
		logger.info('The identity provider answered the sign-in with an error', {
			error: decision.error
		});
		redirect(302, authErrorPath(decision.error));
	}
	if (decision.kind === 'signIn') redirect(302, SIGN_IN_PATH);
	if (decision.kind === 'lostFlow') {
		logger.info('A sign-in came back without its flow cookies');
		redirect(302, authErrorPath('state_mismatch'));
	}
	try {
		return await handle(input);
	} catch (error) {
		if (isHttpError(error, 400)) redirect(302, authErrorPath('token_exchange_failed'));
		throw error;
	}
}

function deleteFlowCookies({
	cookies,
	cookieNames
}: {
	cookies: Cookies;
	cookieNames: CallbackCookieNames;
}) {
	for (const name of [cookieNames.codeVerifier, cookieNames.state]) {
		cookies.delete(name, { path: '/' });
	}
}
