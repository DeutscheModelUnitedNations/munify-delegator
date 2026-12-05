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
	| { kind: 'FACTOR_REMOVED'; factorType: string; factorName?: string }
	| { kind: 'IDENTITY_UNLINKED'; target: string }
	| { kind: 'SUSPENDED' }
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
			return [
				change.factorName
					? m.emailAccountChangedFactorRemovedNamed({
							factor: factorLabel(change.factorType),
							name: change.factorName
						})
					: m.emailAccountChangedFactorRemoved({ factor: factorLabel(change.factorType) })
			];
		case 'IDENTITY_UNLINKED':
			return [m.emailAccountChangedIdentityUnlinked({ provider: change.target })];
		case 'SUSPENDED':
			return [m.emailAccountChangedSuspended()];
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

/** A second factor's kind in words. */
function factorLabel(type: string) {
	if (type === 'WebAuthn') return m.passkeys();
	if (type === 'Totp') return m.authenticatorApp();
	if (type === 'BackupCode') return m.backupCodes();
	return type;
}

/** Renders the mail to `recipient` in their language and the conference's own words. */
export function renderAccountChangedEmail({
	recipient,
	conferenceTitle,
	wording,
	changes
}: {
	recipient: SnapshotUser;
	conferenceTitle: string;
	wording: ConferenceWording;
	changes: readonly AccountChange[];
}) {
	const resetLink = changes.find((change) => change.kind === 'RESET_LINK_SENT')?.link;
	return renderNoticeEmail({
		kind: KIND,
		recipient,
		conferenceTitle,
		wording,
		items: () => changes.flatMap(accountChangeLines),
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
	changes
}: {
	conferenceId: string;
	conferenceTitle: string;
	recipient: SnapshotUser;
	sentById: string;
	changes: readonly AccountChange[];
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
			render: () => renderAccountChangedEmail({ recipient, conferenceTitle, wording, changes })
		});
	} catch (error) {
		logger.error('Sending the account change mail failed', error);
		return error instanceof Error ? error.message : String(error);
	}
}
