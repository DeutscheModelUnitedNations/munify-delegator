// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('$app/env/private', () => ({
	DATABASE_URL: '',
	DATABASE_POOL_SIZE: 1,
	REDIS_URL: undefined
}));

const inserted: unknown[] = [];
vi.mock('#api/db/db', () => ({
	db: {
		query: { conference: { findFirst: async () => ({ title: 'MUN-SH 2027' }) } },
		insert: () => ({ values: async (row: unknown) => inserted.push(row) })
	},
	schema: { accountAction: {} }
}));
vi.mock('#api/pubsub', () => ({ accountActionPubsub: { created: () => undefined } }));
let configured = true;
vi.mock('#api/services/oidc/managementApi', () => ({ managementApiConfigured: () => configured }));

const provider = {
	expirationEnabled: true,
	passwords: [] as string[],
	removed: [] as string[],
	signedOut: [] as string[],
	factors: [] as {
		id: string;
		type: string;
		name?: string;
		createdAt?: string;
		remainCodes?: number;
	}[],
	account: { identities: {} } as Record<string, unknown>,
	/** Thrown by every read of the account, when set. */
	readError: undefined as Error | undefined,
	/** Thrown by the step after the first change of an action, when set. */
	laterError: undefined as Error | undefined,
	/** Thrown by ending the second session, when set. */
	secondSessionError: undefined as Error | undefined
};
vi.mock('#api/services/oidc/providerAccount', async (importOriginal) => ({
	...(await importOriginal<typeof import('#api/services/oidc/providerAccount')>()),
	passwordExpirationEnabled: async () => provider.expirationEnabled,
	setTemporaryPassword: async ({ password, onSet }: { password: string; onSet?: () => void }) => {
		provider.passwords.push(password);
		onSet?.();
		if (provider.laterError) throw provider.laterError;
	},
	readProviderAccount: async () => {
		if (provider.readError) throw provider.readError;
		return { account: provider.account, factors: provider.factors, signIns: [] };
	},
	removeFactor: async ({ factorId }: { factorId: string }) => {
		if (provider.removed.length > 0 && provider.laterError) throw provider.laterError;
		provider.removed.push(factorId);
	},
	setSuspended: async () => undefined,
	signOutEverywhere: async (userId: string, onEnded?: (ended: number) => void) => {
		if (provider.laterError) throw provider.laterError;
		provider.signedOut.push(userId);
		onEnded?.(1);
		if (provider.secondSessionError) throw provider.secondSessionError;
		return 1;
	}
}));

const mails: { changes: unknown[]; complete: boolean }[] = [];
vi.mock('#api/handlers/email/accountChangedEmail', () => ({
	sendAccountChangedEmail: async (args: { changes: unknown[]; complete: boolean }) => {
		mails.push(args);
		return undefined;
	}
}));

const {
	accountActionReasonSchema,
	factorsToRemove,
	performAccountAction,
	readManagedAccount,
	resetLink
} = await import('./accountManagementService');
const { ProviderAccountError } = await import('#api/services/oidc/providerAccount');

const person = {
	id: 'ada',
	email: 'ada@example.org',
	givenName: 'Ada',
	familyName: 'Lovelace',
	locale: 'de',
	birthday: null
};
const act = (action: Parameters<typeof performAccountAction>[0]['action']) =>
	performAccountAction({
		conferenceId: 'c1',
		actorId: 'care',
		person,
		action,
		reason: 'Called from her school, asked for it',
		origin: 'https://delegator.example'
	});

beforeEach(() => {
	inserted.length = 0;
	mails.length = 0;
	provider.expirationEnabled = true;
	provider.passwords.length = 0;
	provider.removed.length = 0;
	provider.signedOut.length = 0;
	provider.factors = [];
	provider.account = { identities: {} };
	provider.readError = undefined;
	provider.laterError = undefined;
	provider.secondSessionError = undefined;
	configured = true;
});

describe('factorsToRemove', () => {
	const totp = { id: 't', type: 'Totp' as const };
	const passkey = { id: 'p', type: 'WebAuthn' as const };
	const codes = { id: 'b', type: 'BackupCode' as const };

	test('removes the backup codes with the last factor they stand in for', () => {
		expect(factorsToRemove({ factors: [totp, codes], factorId: 't' })).toEqual([totp, codes]);
	});

	test('keeps them while another factor remains', () => {
		expect(factorsToRemove({ factors: [totp, passkey, codes], factorId: 't' })).toEqual([totp]);
	});

	test('removes backup codes on their own', () => {
		expect(factorsToRemove({ factors: [totp, codes], factorId: 'b' })).toEqual([codes]);
	});

	test('is undefined for a factor the account does not have', () => {
		expect(factorsToRemove({ factors: [totp], factorId: 'x' })).toBeUndefined();
	});
});

describe('accountActionReasonSchema', () => {
	test('wants a few words, trimmed', () => {
		expect(accountActionReasonSchema.safeParse('  ok  ').success).toBe(false);
		expect(accountActionReasonSchema.parse('  Lost her phone  ')).toBe('Lost her phone');
		expect(accountActionReasonSchema.safeParse('x'.repeat(1001)).success).toBe(false);
	});
});

describe('performAccountAction', () => {
	test('resets the password, logs it and mails the temporary one, answered once', async () => {
		const result = await act({ kind: 'PASSWORD_RESET' });
		expect(provider.passwords).toHaveLength(1);
		expect(result).toEqual({
			complete: true,
			mailSent: true,
			mailError: null,
			resetLinkSent: false,
			temporaryPassword: provider.passwords[0]
		});
		expect(inserted).toMatchObject([
			{ conferenceId: 'c1', userId: 'ada', actorId: 'care', kind: 'PASSWORD_RESET' }
		]);
		expect(mails[0]?.changes).toEqual([
			{ kind: 'PASSWORD_RESET', temporaryPassword: provider.passwords[0], expires: true }
		]);
	});

	test('mails a link instead where the provider cannot make the password expire', async () => {
		provider.expirationEnabled = false;
		const result = await act({ kind: 'PASSWORD_RESET' });
		expect(provider.passwords).toEqual([]);
		expect(result).toMatchObject({ resetLinkSent: true, temporaryPassword: null });
		expect(inserted).toMatchObject([{ kind: 'RESET_LINK_SENT' }]);
		expect(mails[0]?.changes).toEqual([
			{
				kind: 'RESET_LINK_SENT',
				link: 'https://delegator.example/auth/reset-password?email=ada%40example.org'
			}
		]);
	});

	test('refuses a reset whose method changed since the team member confirmed it', async () => {
		provider.expirationEnabled = false;
		await expect(act({ kind: 'PASSWORD_RESET', byLink: false })).rejects.toMatchObject({
			extensions: { code: 'CONFLICT' }
		});
		provider.expirationEnabled = true;
		await expect(act({ kind: 'PASSWORD_RESET', byLink: true })).rejects.toMatchObject({
			extensions: { code: 'CONFLICT' }
		});
		expect(provider.passwords).toEqual([]);
		expect(inserted).toEqual([]);
		await act({ kind: 'PASSWORD_RESET', byLink: false });
		expect(provider.passwords).toHaveLength(1);
	});

	test('keeps a password set before the provider failed to expire it', async () => {
		provider.laterError = new ProviderAccountError('expiring the password failed');
		const result = await act({ kind: 'PASSWORD_RESET' });
		expect(result).toMatchObject({ complete: false, temporaryPassword: provider.passwords[0] });
		expect(inserted).toMatchObject([{ kind: 'PASSWORD_RESET' }]);
		expect(mails[0]?.changes).toEqual([
			{ kind: 'PASSWORD_RESET', temporaryPassword: provider.passwords[0], expires: false }
		]);
	});

	test('logs and mails the factors removed before the provider stopped', async () => {
		provider.factors = [
			{ id: 'p', type: 'WebAuthn', name: 'Laptop' },
			{ id: 'b', type: 'BackupCode' }
		];
		provider.laterError = new ProviderAccountError('removing failed');
		const result = await act({ kind: 'FACTOR_REMOVED', factorId: 'p' });
		expect(result.complete).toBe(false);
		expect(provider.removed).toEqual(['p']);
		expect(inserted).toMatchObject([{ kind: 'FACTOR_REMOVED', detail: 'WebAuthn: Laptop' }]);
		expect(mails[0]?.changes).toEqual([
			{ kind: 'FACTOR_REMOVED', factorType: 'WebAuthn', factorName: 'Laptop', removed: true },
			{ kind: 'FACTOR_REMOVED', factorType: 'BackupCode', factorName: undefined, removed: false }
		]);
	});

	test('logs a suspension whose sign-out failed', async () => {
		provider.laterError = new ProviderAccountError('ending a session failed');
		const result = await act({ kind: 'SUSPENDED' });
		expect(result.complete).toBe(false);
		expect(inserted).toMatchObject([{ kind: 'SUSPENDED', complete: false }]);
		expect(mails[0]?.complete).toBe(false);
		expect(mails[0]?.changes).toEqual([{ kind: 'SUSPENDED', signedOut: false }]);
	});

	test('mails a sign-out that ended only some sessions as such', async () => {
		provider.secondSessionError = new ProviderAccountError('ending a session failed');
		const result = await act({ kind: 'SIGNED_OUT' });
		expect(result.complete).toBe(false);
		expect(inserted).toMatchObject([{ kind: 'SIGNED_OUT', detail: '1', complete: false }]);
		expect(mails[0]?.changes).toEqual([{ kind: 'SIGNED_OUT', everywhere: false }]);
	});

	test('mails a complete sign-out as everywhere', async () => {
		await act({ kind: 'SIGNED_OUT' });
		expect(inserted).toMatchObject([{ kind: 'SIGNED_OUT', complete: true }]);
		expect(mails[0]?.changes).toEqual([{ kind: 'SIGNED_OUT', everywhere: true }]);
	});

	test('changes, logs and mails nothing where the provider refuses the first step', async () => {
		provider.laterError = new ProviderAccountError('ending a session failed');
		await expect(act({ kind: 'SIGNED_OUT' })).rejects.toMatchObject({
			extensions: { code: 'CONFLICT' }
		});
		expect(inserted).toEqual([]);
		expect(mails).toEqual([]);
	});

	test('a reset link names the address to fill in', () => {
		expect(resetLink({ origin: 'https://a.example/', email: 'a+b@example.org' })).toBe(
			'https://a.example/auth/reset-password?email=a%2Bb%40example.org'
		);
	});

	test('removes a factor with the orphaned backup codes, naming both', async () => {
		provider.factors = [
			{ id: 'p', type: 'WebAuthn', name: 'Laptop' },
			{ id: 'b', type: 'BackupCode' }
		];
		await act({ kind: 'FACTOR_REMOVED', factorId: 'p' });
		expect(provider.removed).toEqual(['p', 'b']);
		expect(inserted).toMatchObject([{ detail: 'WebAuthn: Laptop, BackupCode' }]);
	});

	test('answers NOT_FOUND for a factor that is not there', async () => {
		await expect(act({ kind: 'FACTOR_REMOVED', factorId: 'x' })).rejects.toMatchObject({
			extensions: { code: 'NOT_FOUND' }
		});
		expect(inserted).toEqual([]);
	});

	test('signs the person out when suspending', async () => {
		await act({ kind: 'SUSPENDED' });
		expect(provider.signedOut).toEqual(['ada']);
		expect(inserted).toMatchObject([{ kind: 'SUSPENDED', complete: true }]);
		expect(mails[0]?.changes).toEqual([{ kind: 'SUSPENDED', signedOut: true }]);
	});
});

describe('readManagedAccount', () => {
	test('says so where the deployment has no credentials', async () => {
		configured = false;
		expect(await readManagedAccount('ada')).toEqual({ configured: false });
	});

	test('reads the login as the card shows it', async () => {
		provider.expirationEnabled = false;
		provider.account = {
			id: 'ada',
			username: 'ada',
			primaryEmail: 'ada@example.org',
			isSuspended: true,
			hasPassword: true,
			lastSignInAt: 1_000,
			createdAt: 500,
			identities: { google: {}, apple: {} },
			ssoIdentities: [{ issuer: 'https://sso.example', identityId: 'x' }]
		};
		provider.factors = [
			{ id: 'p', type: 'WebAuthn', name: 'Laptop' },
			{ id: 'b', type: 'BackupCode', createdAt: '2026-01-01T00:00:00Z', remainCodes: 7 }
		];
		const account = await readManagedAccount('ada');
		expect(account).toMatchObject({
			configured: true,
			email: 'ada@example.org',
			isSuspended: true,
			temporaryPasswords: false,
			lastSignInAt: new Date(1_000),
			createdAt: new Date(500),
			identities: ['apple', 'google'],
			ssoIdentities: ['https://sso.example']
		});
		expect(account.configured && account.factors).toEqual([
			{
				id: 'p',
				type: 'WebAuthn',
				name: 'Laptop',
				agent: null,
				createdAt: null,
				lastUsedAt: null,
				remainingCodes: null
			},
			{
				id: 'b',
				type: 'BackupCode',
				name: null,
				agent: null,
				createdAt: new Date('2026-01-01T00:00:00Z'),
				lastUsedAt: null,
				remainingCodes: 7
			}
		]);
	});

	test("tells an account that is gone from the provider's other refusals", async () => {
		provider.readError = new ProviderAccountError('gone', true);
		await expect(readManagedAccount('ada')).rejects.toMatchObject({
			extensions: { code: 'NOT_FOUND' }
		});
		provider.readError = new ProviderAccountError('down');
		await expect(readManagedAccount('ada')).rejects.toMatchObject({
			extensions: { code: 'CONFLICT' }
		});
	});
});
