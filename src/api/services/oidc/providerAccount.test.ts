// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('$app/env/private', () => ({ OIDC_ROLE_MAP: { admin: ['delegator-admins'] } }));

// The Management API itself is managementApi's, tested there: here it answers per path.
const calls: { path: string; method?: string; body?: unknown }[] = [];
let answer: (call: { path: string; method?: string }) => Response = () => Response.json({});
const forgotten: string[] = [];
vi.mock('./managementApi', () => ({
	callManagementApi: async (call: { path: string; method?: string; body?: unknown }) => {
		calls.push(call);
		return answer(call);
	},
	forgetAccountState: (userId: string) => forgotten.push(userId),
	responseError: async ({ what, response }: { what: string; response: Response }) =>
		new Error(`${what} failed: ${response.status}`)
}));

const {
	ProviderAccountError,
	deviceOf,
	passwordExpirationEnabled,
	providerSystemRoles,
	readProviderAccount,
	setSuspended,
	setTemporaryPassword,
	signInEvents,
	signOutEverywhere,
	temporaryPassword
} = await import('./providerAccount');

beforeEach(() => {
	calls.length = 0;
	forgotten.length = 0;
	answer = () => Response.json({});
});

const log = (
	id: string,
	key: string,
	createdAt: number,
	result: 'Success' | 'Error' = 'Success'
) => ({
	id,
	key,
	createdAt,
	payload: { result }
});

describe('signInEvents', () => {
	test('keeps the interactions only, newest first', () => {
		const events = signInEvents([
			log('a', 'Interaction.SignIn.Submit', 1),
			log('b', 'ExchangeTokenBy.RefreshToken', 3),
			log('c', 'Interaction.SignIn.Submit', 2, 'Error')
		]);
		expect(events.map((event) => [event.id, event.success])).toEqual([
			['c', false],
			['a', true]
		]);
		expect(events[0]?.at).toEqual(new Date(2));
	});

	test('shows thirty at most', () => {
		const logs = Array.from({ length: 40 }, (_, i) => log(String(i), 'Interaction.SignIn', i));
		expect(signInEvents(logs)).toHaveLength(30);
	});
});

describe('deviceOf', () => {
	test('prefers what the provider parsed', () => {
		expect(
			deviceOf({ userAgentParsed: { browser: { name: 'Firefox' }, os: { name: 'Windows' } } })
		).toBe('Firefox, Windows');
	});

	test('reads browser and system from the user agent itself', () => {
		expect(
			deviceOf({
				userAgent:
					'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15'
			})
		).toBe('Safari, macOS');
		expect(
			deviceOf({
				userAgent:
					'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36 Edg/130.0'
			})
		).toBe('Edge, Windows');
	});

	test('is null without anything to go by', () => {
		expect(deviceOf({})).toBeNull();
	});
});

describe('temporaryPassword', () => {
	test('is four groups of four without look-alikes, with lower, upper case and a digit', () => {
		for (let i = 0; i < 200; i++) {
			const password = temporaryPassword();
			expect(password).toMatch(/^[A-Za-z2-9]{4}(-[A-Za-z2-9]{4}){3}$/);
			expect(password).not.toMatch(/[lIO01o]/);
			expect(password).toMatch(/[a-z]/);
			expect(password).toMatch(/[A-Z]/);
			expect(password).toMatch(/[2-9]/);
		}
	});
});

describe('setTemporaryPassword', () => {
	test('sets the password first, then makes it expire', async () => {
		await setTemporaryPassword({ userId: 'ada', password: 'Ab3d-efgh-ijkm-npqr' });
		expect(calls).toEqual([
			{ path: '/users/ada/password', method: 'PATCH', body: { password: 'Ab3d-efgh-ijkm-npqr' } },
			{ path: '/users/ada/password/expiration', method: 'PATCH', body: { isExpired: true } }
		]);
	});

	test("stops at the provider's refusal, telling its code", async () => {
		answer = () =>
			Response.json({ code: 'password.rejected', message: 'too weak' }, { status: 422 });
		const error = await setTemporaryPassword({ userId: 'ada', password: 'x' }).catch(
			(caught: unknown) => caught
		);
		expect(error).toBeInstanceOf(ProviderAccountError);
		expect(error).toMatchObject({ gone: false, providerCode: 'password.rejected' });
		expect(calls).toHaveLength(1);
	});

	test('tells an account that is gone', async () => {
		answer = () => Response.json({ code: 'entity.not_exists_with_id' }, { status: 404 });
		await expect(setTemporaryPassword({ userId: 'ada', password: 'x' })).rejects.toMatchObject({
			gone: true
		});
	});
});

describe('passwordExpirationEnabled', () => {
	test("follows the sign-in experience's policy", async () => {
		answer = () => Response.json({ passwordExpiration: { enabled: true, validPeriodDays: 3650 } });
		expect(await passwordExpirationEnabled()).toBe(true);
		answer = () => Response.json({ passwordExpiration: { enabled: false } });
		expect(await passwordExpirationEnabled()).toBe(false);
		// an older Logto without the policy
		answer = () => Response.json({ signInMode: 'SignIn' });
		expect(await passwordExpirationEnabled()).toBe(false);
	});
});

describe('signOutEverywhere', () => {
	/** The provider's sessions: deleting one removes it, `starting` ones appear at the next read. */
	function sessions({ open, starting = [] }: { open: string[]; starting?: string[][] }) {
		const live = new Set(open);
		answer = ({ method, path }) => {
			if (method === 'DELETE') {
				live.delete(path.split('/').at(-1)!.split('?')[0]!);
				return new Response(null, { status: 204 });
			}
			const list = [...live].map((uid) => ({ payload: { uid } }));
			for (const uid of starting.shift() ?? []) live.add(uid);
			return Response.json({ sessions: list });
		};
	}

	test('ends every session with its grants and counts them', async () => {
		sessions({ open: ['s1', 's2'] });
		expect(await signOutEverywhere('ada')).toBe(2);
		expect(calls.filter((call) => call.method === 'DELETE').map((call) => call.path)).toEqual([
			'/users/ada/sessions/s1?revokeGrantsTarget=all',
			'/users/ada/sessions/s2?revokeGrantsTarget=all'
		]);
	});

	test('ends a session started while it worked', async () => {
		sessions({ open: ['s1'], starting: [['s2']] });
		const counted: number[] = [];
		expect(await signOutEverywhere('ada', (ended) => counted.push(ended))).toBe(2);
		expect(counted).toEqual([1, 2]);
	});

	test('gives up when sessions keep starting, having counted what it ended', async () => {
		sessions({ open: ['s1'], starting: [['s2'], ['s3'], ['s4']] });
		const counted: number[] = [];
		await expect(signOutEverywhere('ada', (ended) => counted.push(ended))).rejects.toBeInstanceOf(
			ProviderAccountError
		);
		expect(counted).toEqual([1, 2, 3]);
	});
});

describe('setSuspended', () => {
	test("forgets the app's cached account state", async () => {
		await setSuspended({ userId: 'ada', suspended: true });
		expect(calls).toEqual([
			{ path: '/users/ada/is-suspended', method: 'PATCH', body: { isSuspended: true } }
		]);
		expect(forgotten).toEqual(['ada']);
	});
});

describe('readProviderAccount', () => {
	test('reads account, factors and sign-ins, skipping entries it cannot read', async () => {
		answer = ({ path }) => {
			if (path.startsWith('/users/ada?'))
				return Response.json({
					id: 'ada',
					username: 'ada',
					primaryEmail: 'ada@example.org',
					isSuspended: false,
					lastSignInAt: 5,
					identities: { google: {} }
				});
			if (path.endsWith('/mfa-verifications'))
				return Response.json([
					{ id: 'f1', type: 'WebAuthn', name: 'Laptop' },
					{ id: 'f2', type: 'SomethingNew' }
				]);
			return Response.json([log('l1', 'Interaction.SignIn.Submit', 5)]);
		};
		const { account, factors, signIns } = await readProviderAccount('ada');
		expect(account).toMatchObject({ id: 'ada', identities: { google: {} } });
		expect(factors.map((factor) => factor.id)).toEqual(['f1']);
		expect(signIns.map((signIn) => signIn.id)).toEqual(['l1']);
	});

	test('refuses an answer about somebody else', async () => {
		answer = ({ path }) => Response.json(path.startsWith('/users/ada?') ? { id: 'bob' } : []);
		await expect(readProviderAccount('ada')).rejects.toBeInstanceOf(ProviderAccountError);
	});
});

describe('providerSystemRoles', () => {
	test("maps the account's roles through OIDC_ROLE_MAP, never to the link role", async () => {
		answer = () =>
			Response.json([
				{ id: 'r1', name: 'delegator-admins', type: 'User' },
				{ id: 'r2', name: 'member', type: 'User' },
				{ id: 'r3', name: 'chase', type: 'User' },
				{ id: 'r4', name: 'something-else', type: 'User' }
			]);
		expect(await providerSystemRoles('ada')).toEqual(['admin', 'member']);
		expect(calls[0]?.path).toBe('/users/ada/roles?page=1&page_size=100');
	});

	test('is empty for an account without roles', async () => {
		answer = () => Response.json([]);
		expect(await providerSystemRoles('ada')).toEqual([]);
	});

	test('reads every page', async () => {
		const page = (count: number, name: string) =>
			Array.from({ length: count }, (_, i) => ({ id: `${name}${i}`, name }));
		answer = ({ path }) =>
			Response.json(path.includes('page=1&') ? page(100, 'plain') : page(1, 'delegator-admins'));
		expect(await providerSystemRoles('ada')).toEqual(['admin']);
		expect(calls).toHaveLength(2);
	});

	test('is undefined where oidc-mock serves no roles', async () => {
		answer = () => Response.json({ code: 'oidc_mock.no_endpoint' }, { status: 404 });
		expect(await providerSystemRoles('ada')).toBeUndefined();
	});

	test('throws when the provider refuses otherwise or answers something else', async () => {
		answer = () => Response.json({ code: 'auth.forbidden' }, { status: 403 });
		await expect(providerSystemRoles('ada')).rejects.toBeInstanceOf(ProviderAccountError);
		answer = () => Response.json({ roles: [] });
		await expect(providerSystemRoles('ada')).rejects.toBeInstanceOf(ProviderAccountError);
	});
});
