import { m } from '#lib/paraglide/messages';
import { logger } from '#lib/logger';
import type { SnapshotUser } from './dueEmails';
import {
	loadWording,
	renderNoticeEmail,
	sendByHand,
	type ConferenceWording
} from './emailDelivery';

/**
 * Tells somebody what the team changed on their login (`#api/handlers/accountManagement`): every
 * change, always, so an account's owner learns of each one. A new temporary password is in it, as
 * the one way it reaches them. Logged like every mail sent by hand (the log keeps no text, so not
 * the password either). Its text is the conference's own where it wrote one; the list of changes
 * is always the app's.
 */

const KIND = 'ACCOUNT_CHANGED';

/** One change as the mail names it; the factor's and login's names as the provider has them. */
export type AccountChange =
	/** `expires`: false where the provider set the password but could not make it expire. */
	| { kind: 'PASSWORD_RESET'; temporaryPassword: string; expires: boolean }
	| { kind: 'RESET_LINK_SENT'; link: string }
	/** `removed`: false for a factor still there where the provider stopped removing them. */
	| { kind: 'FACTOR_REMOVED'; factorType: string; factorName?: string; removed: boolean }
	| { kind: 'IDENTITY_UNLINKED'; target: string }
	/** `signedOut`: false where the provider suspended it but did not end every session. */
	| { kind: 'SUSPENDED'; signedOut: boolean }
	| { kind: 'UNSUSPENDED' }
	/** `everywhere`: false where the provider stopped before every session ended. */
	| { kind: 'SIGNED_OUT'; everywhere: boolean };

/** A new temporary password, and whether the person is asked for their own at sign-in. */
function passwordResetLines(change: { temporaryPassword: string; expires: boolean }) {
	return [
		change.expires
			? m.emailAccountChangedPasswordReset()
			: m.emailAccountChangedPasswordNotExpired(),
		m.emailAccountChangedTemporaryPassword({ password: change.temporaryPassword })
	];
}

/** The change in the recipient's words; call inside their locale. */
function accountChangeLines(change: AccountChange): string[] {
	switch (change.kind) {
		case 'PASSWORD_RESET':
			return passwordResetLines(change);
		case 'RESET_LINK_SENT':
			return [m.emailAccountChangedResetLink({ link: change.link })];
		case 'FACTOR_REMOVED':
			return [factorLine(change)];
		case 'IDENTITY_UNLINKED':
			return [m.emailAccountChangedIdentityUnlinked({ provider: change.target })];
		case 'SUSPENDED':
			return change.signedOut
				? [m.emailAccountChangedSuspended()]
				: [m.emailAccountChangedSuspended(), m.emailAccountChangedSuspendedNotSignedOut()];
		case 'UNSUSPENDED':
			return [m.emailAccountChangedUnsuspended()];
		case 'SIGNED_OUT':
			return [
				change.everywhere
					? m.emailAccountChangedSignedOut()
					: m.emailAccountChangedSignedOutPartly()
			];
	}
}

/** A removed second factor, or one the provider kept, in words. */
function factorLine(change: { factorType: string; factorName?: string; removed: boolean }) {
	const factor = factorLabel(change.factorType);
	const name = change.factorName;
	if (!change.removed) {
		return name
			? m.emailAccountChangedFactorKeptNamed({ factor, name })
			: m.emailAccountChangedFactorKept({ factor });
	}
	return name
		? m.emailAccountChangedFactorRemovedNamed({ factor, name })
		: m.emailAccountChangedFactorRemoved({ factor });
}

/** A second factor's kind in words. */
function factorLabel(type: string) {
	if (type === 'WebAuthn') return m.passkeys();
	if (type === 'Totp') return m.authenticatorApp();
	if (type === 'BackupCode') return m.backupCodes();
	return type;
}

/**
 * The changes in the recipient's words; where the provider stopped halfway (`complete` false) a
 * last line says so, unless a change already told what is missing (a password not made to expire,
 * a factor still there, sessions not ended).
 */
export function accountChangedItems({
	changes,
	complete
}: {
	changes: readonly AccountChange[];
	complete: boolean;
}) {
	const lines = changes.flatMap(accountChangeLines);
	const told = changes.some(
		(change) =>
			(change.kind === 'PASSWORD_RESET' && !change.expires) ||
			(change.kind === 'SIGNED_OUT' && !change.everywhere) ||
			(change.kind === 'FACTOR_REMOVED' && !change.removed) ||
			(change.kind === 'SUSPENDED' && !change.signedOut)
	);
	return complete || told ? lines : [...lines, m.emailAccountChangedIncomplete()];
}

/** Renders the mail to `recipient` in their language and the conference's own words. */
export function renderAccountChangedEmail({
	recipient,
	conferenceTitle,
	wording,
	changes,
	complete = true
}: {
	recipient: SnapshotUser;
	conferenceTitle: string;
	wording: ConferenceWording;
	changes: readonly AccountChange[];
	/** False where the provider stopped halfway. */
	complete?: boolean;
}) {
	const resetLink = changes.find((change) => change.kind === 'RESET_LINK_SENT')?.link;
	return renderNoticeEmail({
		kind: KIND,
		recipient,
		conferenceTitle,
		wording,
		items: () => accountChangedItems({ changes, complete }),
		button: resetLink ? () => ({ label: m.accountChooseNewPassword(), url: resetLink }) : undefined
	});
}

/**
 * Sends it; answers why it failed, `undefined` when it went out. Never throws: the change it tells
 * of is made already.
 */
export async function sendAccountChangedEmail({
	conferenceId,
	conferenceTitle,
	recipient,
	sentById,
	changes,
	complete
}: {
	conferenceId: string;
	conferenceTitle: string;
	recipient: SnapshotUser;
	sentById: string;
	changes: readonly AccountChange[];
	/** False where the provider stopped halfway: the mail then says not everything was done. */
	complete: boolean;
}) {
	try {
		const wording = await loadWording(conferenceId);
		return await sendByHand({
			conferenceId,
			kind: KIND,
			userId: recipient.id,
			subjectKey: new Date().toISOString(),
			to: recipient.email,
			sentById,
			render: () =>
				renderAccountChangedEmail({ recipient, conferenceTitle, wording, changes, complete })
		});
	} catch (error) {
		logger.error('Sending the account change mail failed', error);
		return error instanceof Error ? error.message : String(error);
	}
}
