import { beforeEach, describe, expect, test, vi } from 'vitest';

const callManagementApi = vi.fn();
const managementApiConfigured = vi.fn(() => true);
vi.mock('#api/services/oidc/managementApi', () => ({ callManagementApi, managementApiConfigured }));

const { identityProviderData, withoutSecrets, REMOVED_SECRET } = await import('./identityProvider');

const json = (body: unknown, total?: number) =>
	new Response(JSON.stringify(body), {
		status: 200,
		headers: total === undefined ? {} : { 'total-number': String(total) }
	});

beforeEach(() => {
	callManagementApi.mockReset();
	managementApiConfigured.mockReturnValue(true);
});

describe('withoutSecrets', () => {
	test('removes secrets at any depth and keeps flags about them', () => {
		expect(
			withoutSecrets({
				id: 'u1',
				hasPassword: true,
				passwordEncrypted: 'hash',
				identities: { google: { userId: 'g1', details: { accessToken: 'tok' } } },
				list: [{ secret: 'totp', codes: ['a', 'b'], type: 'Totp' }]
			})
		).toEqual({
			id: 'u1',
			hasPassword: true,
			passwordEncrypted: REMOVED_SECRET,
			identities: { google: { userId: 'g1', details: { accessToken: REMOVED_SECRET } } },
			list: [{ secret: REMOVED_SECRET, codes: REMOVED_SECRET, type: 'Totp' }]
		});
	});
});

describe('identityProviderData', () => {
	test('reads the account, its second factors and every page of the sign-in log', async () => {
		const firstPage = Array.from({ length: 100 }, (_, index) => ({ id: `log${index}` }));
		callManagementApi.mockImplementation(({ path }: { path: string }) => {
			if (path.startsWith('/users/u%201?')) return json({ id: 'u 1', primaryEmail: 'a@b.c' });
			if (path.endsWith('/mfa-verifications')) return json([{ type: 'Totp', secret: 'x' }]);
			if (path.includes('page=1&')) return json(firstPage, 101);
			if (path.includes('page=2&')) return json([{ id: 'log100', payload: { token: 't' } }], 101);
			return new Response('', { status: 404 });
		});
		const data = await identityProviderData('u 1');
		expect(data).toMatchObject({
			available: true,
			account: { id: 'u 1', primaryEmail: 'a@b.c' },
			mfaVerifications: [{ type: 'Totp', secret: REMOVED_SECRET }],
			logsTruncated: false
		});
		expect(data.available && data.logs).toHaveLength(101);
		expect(data.available && data.logs[100]).toEqual({
			id: 'log100',
			payload: { token: REMOVED_SECRET }
		});
	});

	test('reads on without a total, until a short page', async () => {
		const page = (count: number) => Array.from({ length: count }, (_, index) => ({ id: index }));
		callManagementApi.mockImplementation(({ path }: { path: string }) => {
			if (path.startsWith('/users/u1?')) return json({ id: 'u1' });
			if (path.endsWith('/mfa-verifications')) return json([]);
			if (path.includes('page=1&')) return json(page(100));
			if (path.includes('page=2&')) return json(page(100));
			return json(page(3));
		});
		const data = await identityProviderData('u1');
		expect(data.available && data.logs).toHaveLength(203);
	});

	test('takes an answer that is not the account for none', async () => {
		callManagementApi.mockImplementation(() => json({ issuer: 'https://idp.example.org' }));
		const data = await identityProviderData('u1');
		expect(data).toEqual({
			available: false,
			reason: 'The provider answered no account for this user.'
		});
	});

	test('says why when the provider cannot be read, without throwing', async () => {
		callManagementApi.mockResolvedValue(new Response('nope', { status: 500 }));
		const data = await identityProviderData('u1');
		expect(data.available).toBe(false);
	});

	test('says so without the Management API credentials', async () => {
		managementApiConfigured.mockReturnValue(false);
		expect((await identityProviderData('u1')).available).toBe(false);
		expect(callManagementApi).not.toHaveBeenCalled();
	});
});
