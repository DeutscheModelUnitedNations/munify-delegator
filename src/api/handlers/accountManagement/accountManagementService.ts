import { z } from 'zod';
import { m } from '#lib/paraglide/messages';
import { db, schema } from '#api/db/db';
import { accountActionPubsub } from '#api/pubsub';
import { apiError } from '#api/services/errors';
import { logger } from '#lib/logger';
import { managementApiConfigured } from '#api/services/oidc/managementApi';
import {
	ProviderAccountError,
	passwordExpirationEnabled,
	readProviderAccount,
	removeFactor,
	setSuspended,
	setTemporaryPassword,
	signOutEverywhere,
	temporaryPassword,
	unlinkIdentity,
	type ProviderFactor
} from '#api/services/oidc/providerAccount';
import {
	sendAccountChangedEmail,
	type AccountChange
} from '#api/handlers/email/accountChangedEmail';
import type { SnapshotUser } from '#api/handlers/email/dueEmails';

/**
 * The team's management of somebody's login at the identity provider (Logto, through its
 * Management API): what the card shows of it, and the changes. Each change is logged
 * (`account_action`, with the reason the team member gave) and mailed to the person, always.
 * Checks no permissions; `assertCanManageAccount` comes first.
 */

/** Why: how the team member made sure it is the person asking, what they asked for. */
export const accountActionReasonSchema = z
	.string()
	.trim()
	.min(5, { error: () => m.accountActionReasonTooShort() })
	.max(1000, { error: () => m.accountActionReasonTooLong() });

/** The second factors that sign somebody in on their own; backup codes only stand in for them. */
const PRIMARY_FACTORS = ['Totp', 'WebAuthn'];

function assertConfigured() {
	if (!managementApiConfigured()) {
		throw apiError({ code: 'FORBIDDEN', message: m.accountManagementNotConfigured() });
	}
}

/** The provider's refusal as the team member is told it; the details go to the log. */
function providerFailure(error: unknown) {
	if (error instanceof ProviderAccountError && error.gone) {
		return apiError({ code: 'NOT_FOUND', message: m.accountNotAtProvider() });
	}
	logger.warn('The identity provider refused an account change', error);
	return apiError({ code: 'CONFLICT', message: m.accountProviderRefused() });
}

/** What the card shows of the login; `configured: false` where the deployment has no credentials. */
export async function readManagedAccount(userId: string) {
	if (!managementApiConfigured()) return { configured: false as const };
	try {
		const [{ account, factors, signIns }, temporaryPasswords] = await Promise.all([
			readProviderAccount(userId),
			passwordExpirationEnabled()
		]);
		return {
			configured: true as const,
			username: account.username,
			email: account.primaryEmail,
			hasPassword: account.hasPassword ?? null,
			temporaryPasswords,
			isSuspended: account.isSuspended,
			lastSignInAt: account.lastSignInAt === null ? null : new Date(account.lastSignInAt),
			createdAt: account.createdAt === undefined ? null : new Date(account.createdAt),
			factors: factors.map((factor) => ({
				id: factor.id,
				type: factor.type,
				name: factor.name ?? null,
				agent: factor.agent ?? null,
				createdAt: factor.createdAt ? new Date(factor.createdAt) : null,
				lastUsedAt: factor.lastUsedAt ? new Date(factor.lastUsedAt) : null,
				remainingCodes: factor.remainCodes ?? null
			})),
			identities: Object.keys(account.identities).sort(),
			ssoIdentities: (account.ssoIdentities ?? []).map((sso) => sso.issuer),
			signIns
		};
	} catch (error) {
		throw providerFailure(error);
	}
}

/** What each change needs besides the person. */
interface ActionData {
	/** `byLink`: the method the team member confirmed (a link where the provider cannot expire one). */
	PASSWORD_RESET: { byLink?: boolean };
	FACTOR_REMOVED: { factorId: string };
	IDENTITY_UNLINKED: { target: string };
	SUSPENDED: object;
	UNSUSPENDED: object;
	SIGNED_OUT: object;
}

type InputOf<K extends keyof ActionData> = { kind: K } & ActionData[K];

export type AccountActionInput = { [K in keyof ActionData]: InputOf<K> }[keyof ActionData];

/**
 * What the mail and the log say of a change, filled in step by step as the provider makes it, so
 * a change the provider stops halfway is still logged and mailed as far as it got.
 */
interface Applied {
	changes: AccountChange[];
	detail: string | null;
	/** What the log calls it, where that is not the change asked for. */
	logged?: 'RESET_LINK_SENT';
}

/** What a change needs to know besides its own arguments. */
interface ChangeContext {
	person: SnapshotUser;
	/** The app's address, for links in the mail. */
	origin: string;
}

/**
 * The link that starts the provider's "forgot password" flow for `email`
 * (`src/routes/auth/reset-password`).
 */
export function resetLink({ origin, email }: { origin: string; email: string }) {
	const url = new URL('/auth/reset-password', origin);
	url.searchParams.set('email', email);
	return url.toString();
}

/**
 * The factors to remove with `factorId`: it, and the backup codes when it was the last factor
 * they stand in for, since nothing asks for them then. Undefined when the account has no such
 * factor.
 */
export function factorsToRemove<F extends Pick<ProviderFactor, 'id' | 'type'>>({
	factors,
	factorId
}: {
	factors: readonly F[];
	factorId: string;
}) {
	const factor = factors.find((candidate) => candidate.id === factorId);
	if (!factor) return undefined;
	const remaining = factors.filter((candidate) => candidate.id !== factorId);
	const orphanedCodes = remaining.some((candidate) => PRIMARY_FACTORS.includes(candidate.type))
		? []
		: remaining.filter((candidate) => candidate.type === 'BackupCode');
	return [factor, ...orphanedCodes];
}

/** Per change: makes it at the provider, noting in `applied` what it did as it goes. */
const APPLY: {
	[K in keyof ActionData]: (
		args: { userId: string; action: InputOf<K>; applied: Applied } & ChangeContext
	) => Promise<void>;
} = {
	PASSWORD_RESET: async ({ userId, action, person, origin, applied }) => {
		const expires = await passwordExpirationEnabled();
		if (action.byLink !== undefined && action.byLink === expires) {
			// The policy changed since the team member confirmed the other method
			throw apiError({ code: 'CONFLICT', message: m.accountResetMethodChanged() });
		}
		if (!expires) {
			// Nothing to change at the provider: the person chooses the new password themselves
			applied.changes.push({
				kind: 'RESET_LINK_SENT',
				link: resetLink({ origin, email: person.email })
			});
			applied.logged = 'RESET_LINK_SENT';
			return;
		}
		const reset = {
			kind: 'PASSWORD_RESET' as const,
			temporaryPassword: temporaryPassword(),
			expires: false
		};
		await setTemporaryPassword({
			userId,
			password: reset.temporaryPassword,
			// From here the old password is gone: the new one must reach the person
			onSet: () => applied.changes.push(reset)
		});
		reset.expires = true;
	},
	FACTOR_REMOVED: async ({ userId, action, applied }) => {
		const { factors } = await readProviderAccount(userId);
		const removed = factorsToRemove({ factors, factorId: action.factorId });
		if (!removed) throw apiError({ code: 'NOT_FOUND', message: m.accountFactorNotFound() });
		const done: string[] = [];
		const change = (factor: ProviderFactor, gone: boolean) => ({
			kind: 'FACTOR_REMOVED' as const,
			factorType: factor.type,
			factorName: factor.name,
			removed: gone
		});
		for (const [index, factor] of removed.entries()) {
			try {
				await removeFactor({ userId, factorId: factor.id });
			} catch (error) {
				// The mail names the ones still there; nothing to name if none went
				if (index > 0) applied.changes.push(...removed.slice(index).map((f) => change(f, false)));
				throw error;
			}
			applied.changes.push(change(factor, true));
			done.push(factor.name ? `${factor.type}: ${factor.name}` : factor.type);
			applied.detail = done.join(', ');
		}
	},
	IDENTITY_UNLINKED: async ({ userId, action, applied }) => {
		const { account } = await readProviderAccount(userId);
		if (!(action.target in account.identities)) {
			throw apiError({ code: 'NOT_FOUND', message: m.accountIdentityNotFound() });
		}
		await unlinkIdentity({ userId, target: action.target });
		applied.changes.push({ kind: 'IDENTITY_UNLINKED', target: action.target });
		applied.detail = action.target;
	},
	SUSPENDED: async ({ userId, applied }) => {
		await setSuspended({ userId, suspended: true });
		const suspended = { kind: 'SUSPENDED' as const, signedOut: false };
		applied.changes.push(suspended);
		// Logto refuses new sign-ins; the sessions already open end here
		await signOutEverywhere(userId);
		suspended.signedOut = true;
	},
	UNSUSPENDED: async ({ userId, applied }) => {
		await setSuspended({ userId, suspended: false });
		applied.changes.push({ kind: 'UNSUSPENDED' });
	},
	SIGNED_OUT: async ({ userId, applied }) => {
		const signedOut = { kind: 'SIGNED_OUT' as const, everywhere: false };
		await signOutEverywhere(userId, (ended) => {
			if (ended === 1) applied.changes.push(signedOut);
			applied.detail = String(ended);
		});
		// Only once every session ended does the mail say so
		signedOut.everywhere = true;
		if (applied.changes.length === 0) {
			applied.changes.push(signedOut);
			applied.detail = '0';
		}
	}
};

/**
 * Makes the change at the provider and answers what it did. A refusal before anything changed is
 * thrown as the team member is told it; one after answers `complete: false`, so what changed is
 * still logged and mailed (and a temporary password already set still reaches the team member).
 */
async function applyAtProvider<K extends keyof ActionData>({
	userId,
	action,
	...context
}: {
	userId: string;
	action: InputOf<K>;
} & ChangeContext) {
	const applied: Applied = { changes: [], detail: null };
	try {
		await APPLY[action.kind]({ userId, action, applied, ...context });
		return { applied, complete: true };
	} catch (error) {
		if (applied.changes.length === 0) {
			throw error instanceof ProviderAccountError ? providerFailure(error) : error;
		}
		logger.warn('The identity provider stopped an account change halfway', error);
		return { applied, complete: false };
	}
}

/**
 * Changes the login of `person` at the provider, logs it with `reason` and mails the person. The
 * temporary password of a reset is answered once, for the team member to read out should the
 * mail not arrive; where the provider cannot make one expire, the reset mails a link to choose a
 * new password instead. A failed mail does not undo the change: `mailError` says why it failed.
 * Where the provider stops halfway, what it changed is logged and mailed, answering
 * `complete: false`.
 */
export async function performAccountAction({
	conferenceId,
	actorId,
	person,
	action,
	reason,
	origin
}: {
	conferenceId: string;
	actorId: string;
	person: SnapshotUser;
	action: AccountActionInput;
	reason: string;
	origin: string;
}) {
	assertConfigured();
	const conference = await db.query.conference.findFirst({
		where: { id: conferenceId },
		columns: { title: true }
	});
	if (!conference) throw apiError({ code: 'NOT_FOUND', message: m.notFound() });

	const { applied, complete } = await applyAtProvider({
		userId: person.id,
		action,
		person,
		origin
	});

	await db.insert(schema.accountAction).values({
		conferenceId,
		userId: person.id,
		actorId,
		kind: applied.logged ?? action.kind,
		detail: applied.detail,
		complete,
		reason
	});
	accountActionPubsub.created();

	const mailError = await sendAccountChangedEmail({
		conferenceId,
		conferenceTitle: conference.title,
		recipient: person,
		sentById: actorId,
		changes: applied.changes,
		complete
	});
	const reset = applied.changes.find((change) => change.kind === 'PASSWORD_RESET');
	return {
		complete,
		mailSent: mailError === undefined,
		mailError: mailError ?? null,
		resetLinkSent: applied.logged === 'RESET_LINK_SENT',
		temporaryPassword: reset?.temporaryPassword ?? null
	};
}
