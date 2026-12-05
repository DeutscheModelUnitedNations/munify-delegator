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
		const { account, factors, signIns } = await readProviderAccount(userId);
		return {
			configured: true as const,
			username: account.username,
			email: account.primaryEmail,
			hasPassword: account.hasPassword ?? null,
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
	PASSWORD_RESET: object;
	FACTOR_REMOVED: { factorId: string };
	IDENTITY_UNLINKED: { target: string };
	SUSPENDED: object;
	UNSUSPENDED: object;
	SIGNED_OUT: object;
}

type InputOf<K extends keyof ActionData> = { kind: K } & ActionData[K];

export type AccountActionInput = { [K in keyof ActionData]: InputOf<K> }[keyof ActionData];

/** What the mail and the log say of a change. */
interface Applied {
	changes: AccountChange[];
	detail: string | null;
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

/** Per change: makes it at the provider, answers what the mail and the log say of it. */
const APPLY: {
	[K in keyof ActionData]: (args: { userId: string; action: InputOf<K> }) => Promise<Applied>;
} = {
	PASSWORD_RESET: async ({ userId }) => {
		if (!(await passwordExpirationEnabled())) {
			throw apiError({ code: 'CONFLICT', message: m.accountPasswordExpirationOff() });
		}
		const password = temporaryPassword();
		await setTemporaryPassword({ userId, password });
		return { changes: [{ kind: 'PASSWORD_RESET', temporaryPassword: password }], detail: null };
	},
	FACTOR_REMOVED: async ({ userId, action }) => {
		const { factors } = await readProviderAccount(userId);
		const removed = factorsToRemove({ factors, factorId: action.factorId });
		if (!removed) throw apiError({ code: 'NOT_FOUND', message: m.accountFactorNotFound() });
		for (const factor of removed) await removeFactor({ userId, factorId: factor.id });
		return {
			changes: removed.map((factor) => ({
				kind: 'FACTOR_REMOVED',
				factorType: factor.type,
				factorName: factor.name
			})),
			detail: removed
				.map((factor) => (factor.name ? `${factor.type}: ${factor.name}` : factor.type))
				.join(', ')
		};
	},
	IDENTITY_UNLINKED: async ({ userId, action }) => {
		const { account } = await readProviderAccount(userId);
		if (!(action.target in account.identities)) {
			throw apiError({ code: 'NOT_FOUND', message: m.accountIdentityNotFound() });
		}
		await unlinkIdentity({ userId, target: action.target });
		return {
			changes: [{ kind: 'IDENTITY_UNLINKED', target: action.target }],
			detail: action.target
		};
	},
	SUSPENDED: async ({ userId }) => {
		await setSuspended({ userId, suspended: true });
		// Logto refuses new sign-ins; the sessions already open end here
		await signOutEverywhere(userId);
		return { changes: [{ kind: 'SUSPENDED' }], detail: null };
	},
	UNSUSPENDED: async ({ userId }) => {
		await setSuspended({ userId, suspended: false });
		return { changes: [{ kind: 'UNSUSPENDED' }], detail: null };
	},
	SIGNED_OUT: async ({ userId }) => {
		const sessions = await signOutEverywhere(userId);
		return { changes: [{ kind: 'SIGNED_OUT' }], detail: String(sessions) };
	}
};

/** Makes the change at the provider, telling its refusal as the team member is told it. */
async function applyAtProvider<K extends keyof ActionData>({
	userId,
	action
}: {
	userId: string;
	action: InputOf<K>;
}) {
	try {
		return await APPLY[action.kind]({ userId, action });
	} catch (error) {
		if (error instanceof ProviderAccountError) throw providerFailure(error);
		throw error;
	}
}

/**
 * Changes the login of `person` at the provider, logs it with `reason` and mails the person. The
 * temporary password of a reset is answered once, for the team member to read out should the
 * mail not arrive. A failed mail does not undo the change: `mailError` says why it failed.
 */
export async function performAccountAction({
	conferenceId,
	actorId,
	person,
	action,
	reason
}: {
	conferenceId: string;
	actorId: string;
	person: SnapshotUser;
	action: AccountActionInput;
	reason: string;
}) {
	assertConfigured();
	const conference = await db.query.conference.findFirst({
		where: { id: conferenceId },
		columns: { title: true }
	});
	if (!conference) throw apiError({ code: 'NOT_FOUND', message: m.notFound() });

	const applied = await applyAtProvider({ userId: person.id, action });

	await db.insert(schema.accountAction).values({
		conferenceId,
		userId: person.id,
		actorId,
		kind: action.kind,
		detail: applied.detail,
		reason
	});
	accountActionPubsub.created();

	const mailError = await sendAccountChangedEmail({
		conferenceId,
		conferenceTitle: conference.title,
		recipient: person,
		sentById: actorId,
		changes: applied.changes
	});
	const reset = applied.changes.find((change) => change.kind === 'PASSWORD_RESET');
	return {
		mailSent: mailError === undefined,
		mailError: mailError ?? null,
		temporaryPassword: reset?.temporaryPassword ?? null
	};
}
