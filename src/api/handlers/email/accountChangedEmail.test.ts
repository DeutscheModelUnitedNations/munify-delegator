// @vitest-environment node
import { describe, expect, test, vi } from 'vitest';
import { m } from '#lib/paraglide/messages';

vi.mock('$app/env/private', () => ({
	DATABASE_URL: '',
	DATABASE_POOL_SIZE: 1,
	REDIS_URL: undefined
}));
vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));
vi.mock('#api/pubsub', () => ({ emailLogPubsub: { updated: () => undefined } }));

const sent: { to: string; userId: string | null; sentById: string; text: string }[] = [];
let wordingError: Error | undefined;
vi.mock('./emailDelivery', async (importOriginal) => ({
	...(await importOriginal<typeof import('./emailDelivery')>()),
	loadWording: async () => {
		if (wordingError) throw wordingError;
		return { texts: [], footers: [] };
	},
	sendByHand: async (args: {
		to: string;
		userId: string | null;
		sentById: string;
		render: () => Promise<{ text: string }>;
	}) => {
		sent.push({ ...args, text: (await args.render()).text });
		return undefined;
	}
}));

const { accountChangedItems, renderAccountChangedEmail, sendAccountChangedEmail } =
	await import('./accountChangedEmail');

const recipient = {
	id: 'u1',
	email: 'ada@example.org',
	givenName: 'Ada',
	familyName: 'Lovelace',
	locale: 'de',
	birthday: null
};
const noWording = { texts: [], footers: [] };

describe('the account changed mail', () => {
	test('lists every change, the temporary password included', async () => {
		const mail = await renderAccountChangedEmail({
			recipient,
			conferenceTitle: 'MUN-SH 2027',
			wording: noWording,
			changes: [
				{ kind: 'PASSWORD_RESET', temporaryPassword: 'Ab3d-efgh-ijkm-npqr', expires: true },
				{ kind: 'FACTOR_REMOVED', factorType: 'WebAuthn', factorName: 'Laptop', removed: true },
				{ kind: 'FACTOR_REMOVED', factorType: 'BackupCode', removed: true }
			]
		});
		expect(mail.text).toContain('Vorläufiges Passwort: Ab3d-efgh-ijkm-npqr');
		expect(mail.text).toContain('„Laptop“ wurde entfernt.');
		expect(mail.text).toContain('Backup-Codes');
		expect(mail.html).toContain('Ab3d-efgh-ijkm-npqr');
	});

	test('says so where the password could not be made to expire', async () => {
		const mail = await renderAccountChangedEmail({
			recipient,
			conferenceTitle: 'MUN-SH 2027',
			wording: noWording,
			changes: [
				{ kind: 'PASSWORD_RESET', temporaryPassword: 'Ab3d-efgh-ijkm-npqr', expires: false }
			]
		});
		expect(mail.text).toContain('nicht als vorläufig markieren');
		expect(mail.text).not.toContain('Bei der nächsten Anmeldung wählst du ein neues.');
	});

	test('carries a button for a reset link', async () => {
		const mail = await renderAccountChangedEmail({
			recipient,
			conferenceTitle: 'MUN-SH 2027',
			wording: noWording,
			changes: [{ kind: 'RESET_LINK_SENT', link: 'https://app.example/auth/reset-password' }]
		});
		expect(mail.html).toContain('href="https://app.example/auth/reset-password"');
		expect(mail.text).toContain('Neues Passwort wählen');
	});

	test("is written in the recipient's language", async () => {
		const mail = await renderAccountChangedEmail({
			recipient: { ...recipient, locale: 'en' },
			conferenceTitle: 'MUN-SH 2027',
			wording: noWording,
			changes: [{ kind: 'SUSPENDED', signedOut: true }]
		});
		// m.…() follows the request's locale store, which vitest has none of: the subject shows it
		expect(mail.subject).toBe('Your login was changed');
	});

	test('goes to the person, logged as sent by the team member', async () => {
		expect(
			await sendAccountChangedEmail({
				conferenceId: 'c1',
				conferenceTitle: 'MUN-SH 2027',
				recipient,
				sentById: 'care',
				changes: [{ kind: 'SIGNED_OUT', everywhere: true }],
				complete: true
			})
		).toBeUndefined();
		expect(sent).toMatchObject([{ to: 'ada@example.org', userId: 'u1', sentById: 'care' }]);
		expect(sent[0]?.text).toContain('Du wurdest auf allen Geräten abgemeldet.');
	});

	test('answers why it failed instead of throwing, the change being made already', async () => {
		wordingError = new Error('database gone');
		try {
			expect(
				await sendAccountChangedEmail({
					conferenceId: 'c1',
					conferenceTitle: 'MUN-SH 2027',
					recipient,
					sentById: 'care',
					changes: [{ kind: 'SIGNED_OUT', everywhere: true }],
					complete: true
				})
			).toBe('database gone');
		} finally {
			wordingError = undefined;
		}
	});
});

describe('accountChangedItems', () => {
	const incomplete = m.emailAccountChangedIncomplete();

	test('says a change stopped halfway where no change tells what is missing', () => {
		const unlinked = { kind: 'IDENTITY_UNLINKED' as const, target: 'google' };
		expect(accountChangedItems({ changes: [unlinked], complete: false })).toContain(incomplete);
		expect(accountChangedItems({ changes: [unlinked], complete: true })).not.toContain(incomplete);
	});

	test('names the sessions a suspension did not end', () => {
		const items = accountChangedItems({
			changes: [{ kind: 'SUSPENDED', signedOut: false }],
			complete: false
		});
		expect(items).toEqual([
			m.emailAccountChangedSuspended(),
			m.emailAccountChangedSuspendedNotSignedOut()
		]);
		expect(
			accountChangedItems({ changes: [{ kind: 'SUSPENDED', signedOut: true }], complete: true })
		).toEqual([m.emailAccountChangedSuspended()]);
	});

	test('names the factors the provider kept', () => {
		const items = accountChangedItems({
			changes: [
				{ kind: 'FACTOR_REMOVED', factorType: 'WebAuthn', factorName: 'Laptop', removed: true },
				{ kind: 'FACTOR_REMOVED', factorType: 'BackupCode', removed: false }
			],
			complete: false
		});
		expect(items).toEqual([
			m.emailAccountChangedFactorRemovedNamed({ factor: m.passkeys(), name: 'Laptop' }),
			m.emailAccountChangedFactorKept({ factor: m.backupCodes() })
		]);
	});

	test('says it once only, where a change already tells what is missing', () => {
		for (const change of [
			{ kind: 'SIGNED_OUT' as const, everywhere: false },
			{ kind: 'PASSWORD_RESET' as const, temporaryPassword: 'x', expires: false }
		]) {
			expect(accountChangedItems({ changes: [change], complete: false })).not.toContain(incomplete);
		}
	});
});
