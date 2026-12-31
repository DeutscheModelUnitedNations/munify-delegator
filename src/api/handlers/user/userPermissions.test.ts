import { describe, expect, test, vi } from 'vitest';

// Nothing fills the app's variables in under vitest, and validating them refuses the empty set.
vi.mock('$app/env/private', () => ({
	DATABASE_URL: '',
	DATABASE_POOL_SIZE: 1,
	REDIS_URL: undefined
}));
import type { Context } from '#api/context';
import type { ApiContext } from '#api/rumble';

const { findUser, findRegistration } = vi.hoisted(() => ({
	findUser: vi.fn(),
	findRegistration: vi.fn()
}));
vi.mock('#api/db/db', () => ({
	db: {
		query: {
			user: { findFirst: findUser },
			conferenceParticipant: { findFirst: findRegistration }
		}
	}
}));
vi.mock('#api/rumble', () => ({ abilities: {} }));
vi.mock('#api/services/oidc/OIDC', () => ({ OIDC: {} }));
const {
	assertCanChangeIdentity,
	assertCanCompletePostalGuide,
	assertCanUpdateNewsletterPreferences,
	impersonationHandle
} = await import('./userPermissions');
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

describe('assertCanChangeIdentity', () => {
	/** Ada, registered or not, saving `changes` on her profile, as herself or as a system admin. */
	function saving({
		changes,
		registered = true,
		admin = false
	}: {
		changes: Parameters<typeof assertCanChangeIdentity>[0]['changes'];
		registered?: boolean;
		admin?: boolean;
	}) {
		findUser.mockResolvedValue({
			givenName: 'Ada',
			familyName: 'Lovelace',
			birthday: new Date('2008-12-10')
		});
		findRegistration.mockResolvedValue(registered ? { id: 'participant' } : undefined);
		const ctx = { hasRole: () => admin, oidc: { user: { sub: 'ada' } } };
		// TYPE-SAFETY-EXCEPTION: as `signedInAs`, the check reads only the caller's system role.
		return assertCanChangeIdentity({ ctx: ctx as unknown as ApiContext, id: 'ada', changes });
	}

	test('refuses a registered person another name or birthday', async () => {
		await expect(saving({ changes: { givenName: 'Eve' } })).rejects.toThrow();
		await expect(saving({ changes: { birthday: new Date('2000-01-01') } })).rejects.toThrow();
	});

	test('lets them save what is already there', async () => {
		await expect(saving({ changes: { givenName: 'Ada' } })).resolves.toBeUndefined();
	});

	test('leaves whoever is not registered, and system admins, free', async () => {
		const changes = { givenName: 'Eve' };
		await expect(saving({ changes, registered: false })).resolves.toBeUndefined();
		await expect(saving({ changes, admin: true })).resolves.toBeUndefined();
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
