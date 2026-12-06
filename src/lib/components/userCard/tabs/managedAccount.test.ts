import { describe, expect, test, vi } from 'vitest';

const called: { name: string; args: { userId: string } }[] = [];
/** While set, every mutation waits for it, as a slow provider would. */
let held: Promise<void> | undefined;
/** The names of mutations that fail, as the provider refusing would. */
const failing = new Set<string>();
const record =
	(name: string) =>
	async ({ __args }: { __args: { userId: string } }) => {
		called.push({ name, args: __args });
		await held;
		if (failing.has(name)) throw new Error('refused');
		return { mailSent: true };
	};
const toastCalls: [string, string][] = [];
vi.mock('svelte-sonner', () => ({
	toast: {
		success: (text: string) => toastCalls.push(['success', text]),
		warning: (text: string) => toastCalls.push(['warning', text])
	}
}));
vi.mock('#lib/api/rumbleClient/client', () => ({
	client: {
		mutate: {
			resetAccountPassword: record('resetAccountPassword'),
			removeAccountFactor: record('removeAccountFactor'),
			unlinkAccountIdentity: record('unlinkAccountIdentity'),
			setAccountSuspended: record('setAccountSuspended'),
			signOutAccountEverywhere: record('signOutAccountEverywhere')
		}
	}
}));

const {
	accountActionKindLabel,
	accountActionText,
	announceAccountAction,
	factorText,
	formatAccountDate,
	newerReset,
	passwordText,
	performAccountAction,
	reasonIsValid,
	signInEventLabel,
	withCurrentResetMethod
} = await import('./managedAccount');

const base = { userId: 'ada', conferenceId: 'c1', reason: 'Lost her phone' };

describe('performAccountAction', () => {
	test('calls the mutation of each change with what it needs', async () => {
		called.length = 0;
		await performAccountAction({ ...base, request: { kind: 'resetPassword', byLink: false } });
		await performAccountAction({
			...base,
			request: { kind: 'removeFactor', factorId: 'f1', label: 'Passkey' }
		});
		await performAccountAction({ ...base, request: { kind: 'unlinkIdentity', target: 'google' } });
		await performAccountAction({ ...base, request: { kind: 'suspend' } });
		await performAccountAction({ ...base, request: { kind: 'unsuspend' } });
		await performAccountAction({ ...base, request: { kind: 'signOut' } });
		expect(called).toEqual([
			{ name: 'resetAccountPassword', args: { ...base, byLink: false } },
			{ name: 'removeAccountFactor', args: { ...base, factorId: 'f1' } },
			{ name: 'unlinkAccountIdentity', args: { ...base, target: 'google' } },
			{ name: 'setAccountSuspended', args: { ...base, suspended: true } },
			{ name: 'setAccountSuspended', args: { ...base, suspended: false } },
			{ name: 'signOutAccountEverywhere', args: base }
		]);
	});

	test('starts a change to a login only once the one before finished', async () => {
		called.length = 0;
		let release = () => {};
		held = new Promise((resolve) => (release = resolve));
		const reset = { kind: 'resetPassword' as const, byLink: false };
		const first = performAccountAction({ ...base, request: reset });
		const second = performAccountAction({ ...base, request: reset });
		const other = performAccountAction({ ...base, userId: 'bob', request: reset });
		await vi.waitFor(() => expect(called).toHaveLength(2));
		// Ada's second reset waits for her first; Bob's login is another queue
		expect(called.map(({ args }) => args.userId)).toEqual(['ada', 'bob']);
		held = undefined;
		release();
		await Promise.all([first, second, other]);
		expect(called.map(({ args }) => args.userId)).toEqual(['ada', 'bob', 'ada']);
	});

	test('runs the next change even where the one before failed', async () => {
		called.length = 0;
		failing.add('removeAccountFactor');
		const refused = performAccountAction({
			...base,
			request: { kind: 'removeFactor', factorId: 'gone', label: 'Passkey' }
		});
		const next = performAccountAction({ ...base, request: { kind: 'signOut' } });
		await expect(refused).rejects.toThrow('refused');
		await next;
		failing.clear();
		expect(called.map(({ name }) => name)).toEqual([
			'removeAccountFactor',
			'signOutAccountEverywhere'
		]);
	});
});

describe('the words for it', () => {
	test('every change has a title and an explanation, naming what it removes', () => {
		expect(accountActionText({ kind: 'resetPassword', byLink: true }).text).not.toBe(
			accountActionText({ kind: 'resetPassword', byLink: false }).text
		);
		const kinds = ['suspend', 'unsuspend', 'signOut'] as const;
		for (const kind of kinds) {
			const text = accountActionText({ kind });
			expect(text.title, kind).not.toBe('');
			expect(text.text, kind).not.toBe('');
		}
		expect(
			accountActionText({ kind: 'removeFactor', factorId: 'f', label: 'Passkey „Laptop“' }).text
		).toContain('Passkey „Laptop“');
		expect(accountActionText({ kind: 'unlinkIdentity', target: 'github' }).text).toContain(
			'github'
		);
	});

	test('factors read as their kind and name; unknown ones as they are', () => {
		expect(factorText({ type: 'WebAuthn', name: 'Laptop' })).toMatch(/„Laptop“$/);
		expect(factorText({ type: 'Totp' })).not.toBe('Totp');
		expect(factorText({ type: 'EmailVerificationCode' })).toBe('EmailVerificationCode');
	});

	test('log keys and logged kinds read as words; unknown ones as they are', () => {
		expect(signInEventLabel('Interaction.SignIn.Submit')).not.toContain('Interaction');
		expect(signInEventLabel('Interaction.Other')).toBe('Interaction.Other');
		expect(accountActionKindLabel({ kind: 'SUSPENDED', complete: true })).not.toBe('SUSPENDED');
		expect(accountActionKindLabel({ kind: 'SOMETHING', complete: true })).toBe('SOMETHING');
	});

	test('a sign-out stopped halfway does not read as everywhere', () => {
		const everywhere = accountActionKindLabel({ kind: 'SIGNED_OUT', complete: true });
		const partly = accountActionKindLabel({ kind: 'SIGNED_OUT', complete: false });
		expect(partly).not.toBe(everywhere);
		expect(accountActionKindLabel({ kind: 'SUSPENDED', complete: false })).toBe(
			accountActionKindLabel({ kind: 'SUSPENDED', complete: true })
		);
	});

	test('a missing time reads "never"', () => {
		expect(formatAccountDate(null)).not.toBe('');
		expect(formatAccountDate(new Date('2026-12-05T10:00:00Z'))).toContain('2026');
	});

	test('a reason needs five characters besides spaces', () => {
		expect(reasonIsValid('  abcd ')).toBe(false);
		expect(reasonIsValid('abcde')).toBe(true);
	});
});

describe('announceAccountAction', () => {
	test('says when the mail did not go out, and why', () => {
		toastCalls.length = 0;
		announceAccountAction({ mailSent: true });
		announceAccountAction({ mailSent: false, mailError: 'SMTP down' });
		expect(toastCalls.map(([kind]) => kind)).toEqual(['success', 'warning']);
		announceAccountAction({ mailSent: true, resetLinkSent: true });
		expect(toastCalls[2]?.[1]).not.toBe(toastCalls[0]?.[1]);
		expect(toastCalls[1]?.[1]).toContain('SMTP down');
	});

	test('warns when the provider made the change only in part', () => {
		toastCalls.length = 0;
		announceAccountAction({ complete: false, mailSent: true });
		expect(toastCalls.map(([kind]) => kind)).toEqual(['warning', 'success']);
	});
});

describe('passwordText', () => {
	test('tells a password the provider did not report from none', () => {
		const texts = [passwordText(true), passwordText(false), passwordText(null)];
		expect(new Set(texts).size).toBe(3);
	});
});

describe('newerReset', () => {
	const done = (seq: number, temporaryPassword: string | null) => ({
		seq,
		temporaryPassword,
		mailSent: true,
		complete: true
	});

	test('shows the password of the latest reset, whichever finishes last', () => {
		const second = newerReset(null, done(2, 'bbbb'));
		expect(newerReset(second, done(1, 'aaaa'))?.password).toBe('bbbb');
		const first = newerReset(null, done(1, 'aaaa'));
		expect(newerReset(first, done(2, 'bbbb'))?.password).toBe('bbbb');
	});

	test('keeps the shown password when a change without one finishes', () => {
		const shown = newerReset(null, done(1, 'aaaa'));
		expect(newerReset(shown, done(3, null))).toBe(shown);
		expect(newerReset(null, done(3, null))).toBeNull();
	});

	test('says whether it was mailed and expires', () => {
		expect(
			newerReset(null, { seq: 1, temporaryPassword: 'aaaa', mailSent: false, complete: false })
		).toEqual({ seq: 1, password: 'aaaa', mailed: false, expires: false });
	});
});

describe('withCurrentResetMethod', () => {
	test('follows the method the account offers now', () => {
		const request = { kind: 'resetPassword' as const, byLink: false };
		expect(withCurrentResetMethod({ request, temporaryPasswords: false })).toEqual({
			kind: 'resetPassword',
			byLink: true
		});
		expect(withCurrentResetMethod({ request, temporaryPasswords: true })).toBe(request);
		expect(
			withCurrentResetMethod({
				request: { kind: 'resetPassword', byLink: true },
				temporaryPasswords: true
			})
		).toEqual({ kind: 'resetPassword', byLink: false });
	});

	test('keeps a reset as asked when the account does not say', () => {
		const request = { kind: 'resetPassword' as const, byLink: false };
		expect(withCurrentResetMethod({ request, temporaryPasswords: null })).toBe(request);
	});

	test('leaves other changes alone', () => {
		const request = { kind: 'signOut' as const };
		expect(withCurrentResetMethod({ request, temporaryPasswords: false })).toBe(request);
	});
});
