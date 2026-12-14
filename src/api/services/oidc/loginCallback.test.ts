import { error, isRedirect, redirect, type Cookies } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { describe, expect, test, vi } from 'vitest';
import { authErrorPath, decideLoginCallback, handleLoginCallback } from './loginCallback';

const cookieNames = {
	codeVerifier: 'cv',
	state: 'st',
	accessToken: 'at',
	idToken: 'it',
	refreshToken: 'rt'
};

const flowCookies = { cv: 'verifier', st: 'state' };

function callback(query: string) {
	return new URLSearchParams(query);
}

describe('decideLoginCallback', () => {
	test('a provider error goes to the error page, whatever cookies there are', () => {
		expect(
			decideLoginCallback({
				params: callback('error=access_denied&state=x'),
				hasFlowCookies: true,
				hasSession: true
			})
		).toEqual({ kind: 'providerError', error: 'access_denied' });
	});

	test('a callback with its flow cookies is redeemed', () => {
		expect(
			decideLoginCallback({
				params: callback('code=c&state=x'),
				hasFlowCookies: true,
				hasSession: false
			})
		).toEqual({ kind: 'resolve' });
	});

	test('a callback reloaded after it was redeemed sends a signed in person on (#610)', () => {
		expect(
			decideLoginCallback({
				params: callback('code=c&state=x'),
				hasFlowCookies: false,
				hasSession: true
			})
		).toEqual({ kind: 'signIn' });
	});

	test('a callback URL without state starts a fresh sign-in (#629)', () => {
		expect(
			decideLoginCallback({ params: callback('code=c'), hasFlowCookies: false, hasSession: false })
		).toEqual({ kind: 'signIn' });
	});

	test('a real callback whose flow cookies are gone is not restarted, so it cannot loop', () => {
		expect(
			decideLoginCallback({
				params: callback('code=c&state=x'),
				hasFlowCookies: false,
				hasSession: false
			})
		).toEqual({ kind: 'lostFlow' });
	});
});

function inputFor({ query, cookies }: { query: string; cookies: Record<string, string> }) {
	const deleted: string[] = [];
	const jar: Pick<Cookies, 'get' | 'delete'> = {
		get: (name) => cookies[name],
		delete: (name) => {
			deleted.push(name);
		}
	};
	const event = { url: new URL(`https://example.org/auth/login-callback?${query}`), cookies: jar };
	// TYPE-SAFETY-EXCEPTION: the callback handling reads only `url` and the cookies it is given
	const input = { event, resolve: vi.fn() } as unknown as Parameters<Handle>[0];
	return { input, deleted };
}

async function redirectOf(promise: Promise<unknown>) {
	try {
		await promise;
	} catch (thrown) {
		if (isRedirect(thrown)) return thrown.location;
		throw thrown;
	}
	throw new Error('expected a redirect');
}

describe('handleLoginCallback', () => {
	test('lets the library redeem a callback with its flow cookies', async () => {
		const { input } = inputFor({ query: 'code=c&state=x', cookies: flowCookies });
		const handle = vi.fn<Handle>(() => redirect(302, '/dashboard/abc'));
		expect(await redirectOf(handleLoginCallback({ input, cookieNames, handle }))).toBe(
			'/dashboard/abc'
		);
		expect(handle).toHaveBeenCalledOnce();
	});

	test("turns the library's bare 400 into the auth error page (#610)", async () => {
		const { input } = inputFor({ query: 'code=c&state=x', cookies: flowCookies });
		const handle = vi.fn<Handle>(() => error(400, 'Sign in failed.'));
		expect(await redirectOf(handleLoginCallback({ input, cookieNames, handle }))).toBe(
			authErrorPath('token_exchange_failed')
		);
	});

	test('passes other failures on', async () => {
		const { input } = inputFor({ query: 'code=c&state=x', cookies: flowCookies });
		const handle = vi.fn<Handle>(() => Promise.reject(new Error('database down')));
		await expect(handleLoginCallback({ input, cookieNames, handle })).rejects.toThrow(
			'database down'
		);
	});

	test('sends a stale callback of a signed in person on without the library', async () => {
		const { input } = inputFor({ query: 'code=c&state=x', cookies: { at: 'token' } });
		const handle = vi.fn<Handle>();
		expect(await redirectOf(handleLoginCallback({ input, cookieNames, handle }))).toBe('/login');
		expect(handle).not.toHaveBeenCalled();
	});

	test('starts a fresh sign-in for a callback URL without state (#629)', async () => {
		const { input } = inputFor({ query: 'code=c', cookies: {} });
		expect(
			await redirectOf(handleLoginCallback({ input, cookieNames, handle: vi.fn<Handle>() }))
		).toBe('/login');
	});

	test('explains a callback whose flow cookies are gone', async () => {
		const { input } = inputFor({ query: 'code=c&state=x', cookies: {} });
		expect(
			await redirectOf(handleLoginCallback({ input, cookieNames, handle: vi.fn<Handle>() }))
		).toBe(authErrorPath('state_mismatch'));
	});

	test('shows a provider error and drops the flow cookies', async () => {
		const { input, deleted } = inputFor({ query: 'error=access_denied', cookies: flowCookies });
		const handle = vi.fn<Handle>();
		expect(await redirectOf(handleLoginCallback({ input, cookieNames, handle }))).toBe(
			'/auth/error?type=access_denied'
		);
		expect(deleted).toEqual(['cv', 'st']);
		expect(handle).not.toHaveBeenCalled();
	});
});
