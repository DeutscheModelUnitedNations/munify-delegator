import { validated } from '#api/services/argSchemas';
import {
	queryField,
	mutationField,
	implementObject,
	implementQuery,
	objectType,
	type ApiContext
} from '#api/rumble';
import { z } from 'zod';
import {
	assertCanManageAccount,
	canManageAccount,
	registerAccountActionAbilities
} from './accountManagementPermissions';
import {
	accountActionReasonSchema,
	performAccountAction,
	readManagedAccount,
	type AccountActionInput
} from './accountManagementService';

registerAccountActionAbilities();

/**
 * The team's management of somebody's login at the identity provider, from their user card:
 * what it looks like there, the changes (each logged with its reason and mailed to the person),
 * and the log of them. Never for an AI assistant.
 */

implementObject({ table: 'accountAction' });
implementQuery({ table: 'accountAction' });

const AccountFactor = objectType('AccountFactor', {
	description: 'A second factor of the login: a passkey, an authenticator app or backup codes.',
	fields: {
		id: 'ID',
		type: { type: 'String', description: 'Totp, WebAuthn (passkey), BackupCode, …' },
		name: { type: 'String', nullable: true, description: "A passkey's name." },
		agent: { type: 'String', nullable: true, description: 'The browser it was added with.' },
		createdAt: { type: 'DateTime', nullable: true },
		lastUsedAt: { type: 'DateTime', nullable: true },
		remainingCodes: { type: 'Int', nullable: true, description: 'Backup codes not used yet.' }
	}
});

const AccountSignIn = objectType('AccountSignIn', {
	description: 'A sign-in attempt at the provider; where it came from is left out.',
	fields: {
		id: 'ID',
		key: { type: 'String', description: "The provider's log key, e.g. Interaction.SignIn.Submit." },
		at: 'DateTime',
		success: 'Boolean',
		device: { type: 'String', nullable: true, description: 'Browser and system.' }
	}
});

const ManagedAccount = objectType('ManagedAccount', {
	description: "Somebody's login at the identity provider, as the team sees it.",
	fields: {
		configured: {
			type: 'Boolean',
			description: 'Whether the deployment can reach the provider; everything else is null without.'
		},
		username: { type: 'String', nullable: true },
		email: { type: 'String', nullable: true, description: 'The address the login uses.' },
		hasPassword: { type: 'Boolean', nullable: true },
		temporaryPasswords: {
			type: 'Boolean',
			nullable: true,
			description:
				'Whether a reset gives a temporary password (the provider can make it expire); a link to choose a new one is mailed otherwise.'
		},
		isSuspended: { type: 'Boolean', nullable: true },
		lastSignInAt: { type: 'DateTime', nullable: true },
		createdAt: { type: 'DateTime', nullable: true },
		factors: { type: [AccountFactor], nullable: true },
		identities: {
			type: ['String'],
			nullable: true,
			description: 'Linked social logins (google, …).'
		},
		ssoIdentities: {
			type: ['String'],
			nullable: true,
			description: 'Linked single sign-on issuers.'
		},
		signIns: { type: [AccountSignIn], nullable: true }
	}
});

const AccountActionResult = objectType('AccountActionResult', {
	fields: {
		complete: {
			type: 'Boolean',
			description:
				'False where the provider stopped halfway: what it changed is logged and a mail telling of it is attempted (mailSent), the rest is not done.'
		},
		mailSent: 'Boolean',
		resetLinkSent: {
			type: 'Boolean',
			description:
				'Whether the reset used a link to choose a new password instead of a temporary password; mailSent says whether the mail with it went out.'
		},
		mailError: {
			type: 'String',
			nullable: true,
			description: 'Why the mail service did not send it.'
		},
		temporaryPassword: {
			type: 'String',
			nullable: true,
			description:
				'The new temporary password of a reset, answered this once to read out should the mail not arrive.'
		}
	}
});

const accountArgsSchema = z.looseObject({ reason: accountActionReasonSchema });

async function change({
	ctx,
	args,
	action
}: {
	ctx: ApiContext;
	args: { conferenceId: string; userId: string; reason: string };
	action: AccountActionInput;
}) {
	const { actorId, person } = await assertCanManageAccount({
		ctx,
		conferenceId: args.conferenceId,
		userId: args.userId
	});
	return performAccountAction({
		conferenceId: args.conferenceId,
		actorId,
		person,
		action,
		reason: args.reason,
		origin: ctx.requestUrl().origin
	});
}

/** Who may, for reading and changing alike. */
const ACCESS_NOTE =
	'FORBIDDEN for an AI assistant and while impersonating; NOT_FOUND unless the caller holds manageAccounts in the conference and looks after the person (the rule of impersonation).';

const CHANGE_NOTE = `Logged with the reason; a mail to the person (ACCOUNT_CHANGED) is attempted every time, mailSent and mailError say whether it went out (a failed mail does not undo the change). ${ACCESS_NOTE} FORBIDDEN too where the deployment has no Management API credentials; CONFLICT when the provider refuses before anything changed (complete: false where it stops halfway).`;

queryField('canManageAccount', {
	description: "Whether the caller may manage this person's login from this conference.",
	type: 'Boolean',
	args: { conferenceId: 'ID', userId: 'ID' },
	resolve: ({ args, context: ctx }) => canManageAccount({ ctx, ...args })
});

queryField('managedAccount', {
	description: `What the identity provider holds of the person's login: password, second factors, linked logins, suspension and recent sign-ins (without addresses). Read from the provider on every call, not live; configured: false where the deployment has no Management API credentials. ${ACCESS_NOTE} CONFLICT when the provider cannot be read.`,
	type: ManagedAccount,
	args: {
		conferenceId: 'ID',
		userId: 'ID',
		revision: {
			type: 'Int',
			nullable: true,
			description: 'Ignored; a new value makes the client ask again after a change.'
		}
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanManageAccount({ ctx, conferenceId: args.conferenceId, userId: args.userId });
		const account = await readManagedAccount(args.userId);
		return account.configured
			? account
			: {
					configured: false,
					username: null,
					email: null,
					hasPassword: null,
					temporaryPasswords: null,
					isSuspended: null,
					lastSignInAt: null,
					createdAt: null,
					factors: null,
					identities: null,
					ssoIdentities: null,
					signIns: null
				};
	}
});

/** The arguments every change takes: whose login, from which conference, why. */
const changeArgs = {
	conferenceId: 'ID',
	userId: 'ID',
	reason: {
		type: 'String',
		description: 'How the caller made sure it is the person asking, and what they asked for.'
	}
} as const;

mutationField('resetAccountPassword', {
	description: `Resets the password. Where the provider's password expiration policy is on, the login gets a new temporary password, which the provider asks to change at the next sign-in; the mail to the person carries it and it is answered once. Otherwise nothing changes at the provider and the person is mailed a link to choose a new password themselves (resetLinkSent). byLink names the method the caller confirmed (ManagedAccount.temporaryPasswords): CONFLICT when the policy changed since. ${CHANGE_NOTE}`,
	type: AccountActionResult,
	args: {
		...changeArgs,
		byLink: {
			type: 'Boolean',
			nullable: true,
			description:
				'The method the caller confirmed: true for the link, false for a temporary password.'
		}
	},
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: accountArgsSchema });
		return change({
			ctx,
			args,
			action: { kind: 'PASSWORD_RESET', byLink: args.byLink ?? undefined }
		});
	}
});

mutationField('removeAccountFactor', {
	description: `Removes a second factor (a passkey, the authenticator app, the backup codes); removing the last passkey or app removes the backup codes too. ${CHANGE_NOTE}`,
	type: AccountActionResult,
	args: { ...changeArgs, factorId: 'ID' },
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: accountArgsSchema });
		return change({ ctx, args, action: { kind: 'FACTOR_REMOVED', factorId: args.factorId } });
	}
});

mutationField('unlinkAccountIdentity', {
	description: `Unlinks a social login (google, apple, …) from the account. ${CHANGE_NOTE}`,
	type: AccountActionResult,
	args: { ...changeArgs, target: 'String' },
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: accountArgsSchema });
		return change({ ctx, args, action: { kind: 'IDENTITY_UNLINKED', target: args.target } });
	}
});

mutationField('setAccountSuspended', {
	description: `Suspends the account (no sign-in anywhere, every session ended) or lifts the suspension. ${CHANGE_NOTE}`,
	type: AccountActionResult,
	args: { ...changeArgs, suspended: 'Boolean' },
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: accountArgsSchema });
		return change({ ctx, args, action: { kind: args.suspended ? 'SUSPENDED' : 'UNSUSPENDED' } });
	}
});

mutationField('signOutAccountEverywhere', {
	description: `Ends every session of the account at the provider and revokes every app's grants; access tokens apps already hold run out on their own. ${CHANGE_NOTE}`,
	type: AccountActionResult,
	args: changeArgs,
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: accountArgsSchema });
		return change({ ctx, args, action: { kind: 'SIGNED_OUT' } });
	}
});
