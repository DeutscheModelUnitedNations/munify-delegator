import { describe, expect, test, vi } from 'vitest';

// Nothing fills the app's variables in under vitest, and validating them refuses the empty set.
vi.mock('$app/env/private', () => ({
	DATABASE_URL: '',
	DATABASE_POOL_SIZE: 1,
	REDIS_URL: undefined
}));
import type { Context } from '#api/context';

vi.mock('#api/db/db', () => ({ db: {} }));
vi.mock('#api/rumble', () => ({ abilityBuilder: {} }));
vi.mock('#api/services/oidc/OIDC', () => ({ OIDC: {} }));
const { assertCanCompletePostalGuide, assertCanUpdateNewsletterPreferences, impersonationHandle } =
	await import('./userPermissions');
const { IMPERSONATION_RETURN_COOKIE } = await import('./impersonationReturn');

function signedInAs(email: string | undefined): Context {
	const ctx = { oidc: { user: email === undefined ? undefined : { sub: 'u', email } } };
	// TYPE-SAFETY-EXCEPTION: the check reads only the caller's email, and building a real
	// RequestEvent here would test SvelteKit, not it.
	return ctx as Context;
}

const optIn = (email: string) => ({ email, wantsToReceiveGeneralInformation: true });

describe('assertCanUpdateNewsletterPreferences', () => {
	test('the account itself opts in, whatever the case of either address', () => {
		expect(() =>
			assertCanUpdateNewsletterPreferences({
				ctx: signedInAs('Ada@Example.org'),
				args: optIn('ADA@example.ORG')
			})
		).not.toThrow();
	});

	test('nobody opts in another address, or without a session', () => {
		expect(() =>
			assertCanUpdateNewsletterPreferences({
				ctx: signedInAs('ada@example.org'),
				args: optIn('bob@example.org')
			})
		).toThrow();
		expect(() =>
			assertCanUpdateNewsletterPreferences({ ctx: signedInAs(undefined), args: optIn('a@b.de') })
		).toThrow();
	});

	test('anybody opts out', () => {
		expect(() =>
			assertCanUpdateNewsletterPreferences({
				ctx: signedInAs(undefined),
				args: { email: 'bob@example.org', wantsToReceiveGeneralInformation: false }
			})
		).not.toThrow();
	});
});

describe('assertCanCompletePostalGuide', () => {
	function caller(options: { impersonator?: object; mcp?: object }): Context {
		const ctx = {
			oidc: { user: { sub: 'ada' }, impersonator: options.impersonator },
			mcp: options.mcp,
			mustBeLoggedIn: () => ({ sub: 'ada' })
		};
		// TYPE-SAFETY-EXCEPTION: as `signedInAs`, the check reads only who the caller is.
		return ctx as unknown as Context;
	}

	test('whoever watched it completes it for themselves', () => {
		expect(assertCanCompletePostalGuide(caller({}))).toBe('ada');
	});

	test('neither who impersonates nor an AI assistant does', () => {
		expect(() => assertCanCompletePostalGuide(caller({ impersonator: { sub: 'care' } }))).toThrow();
		expect(() => assertCanCompletePostalGuide(caller({ mcp: {} }))).toThrow();
	});
});

describe('impersonationHandle', () => {
	/** Runs the hook for a request with `oidc` as its loaded session; answers whether the remembered page survived. */
	async function keepsReturnPath(oidc: object | undefined) {
		const values = new Map([[IMPERSONATION_RETURN_COOKIE, 'remembered']]);
		const event = {
			locals: { oidc },
			cookies: {
				get: (name: string) => values.get(name),
				delete: (name: string) => void values.delete(name)
			}
		};
		const resolve = vi.fn(async () => new Response());
		// TYPE-SAFETY-EXCEPTION: the hook reads only the session and the cookies here, and building a
		// real RequestEvent would test SvelteKit, not it.
		await impersonationHandle({ event, resolve } as unknown as Parameters<
			typeof impersonationHandle
		>[0]);
		expect(resolve).toHaveBeenCalled();
		return values.has(IMPERSONATION_RETURN_COOKIE);
	}

	test('forgets the page once a session runs no impersonation', async () => {
		expect(await keepsReturnPath({ user: { sub: 'actor' } })).toBe(false);
	});

	test('keeps it on routes that load no session at all (`/mcp`)', async () => {
		expect(await keepsReturnPath(undefined)).toBe(true);
	});
});
