import { z } from 'zod';
import { object, query, schemaBuilder, type ApiContext } from '#api/rumble';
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

object({ table: 'accountAction' });
query({ table: 'accountAction' });

const AccountFactor = schemaBuilder.simpleObject('AccountFactor', {
	description: 'A second factor of the login: a passkey, an authenticator app or backup codes.',
	fields: (t) => ({
		id: t.id(),
		type: t.string({ description: 'Totp, WebAuthn (passkey), BackupCode, …' }),
		name: t.string({ nullable: true, description: "A passkey's name." }),
		agent: t.string({ nullable: true, description: 'The browser it was added with.' }),
		createdAt: t.field({ type: 'Date', nullable: true }),
		lastUsedAt: t.field({ type: 'Date', nullable: true }),
		remainingCodes: t.int({ nullable: true, description: 'Backup codes not used yet.' })
	})
});

const AccountSignIn = schemaBuilder.simpleObject('AccountSignIn', {
	description: 'A sign-in attempt at the provider; where it came from is left out.',
	fields: (t) => ({
		id: t.id(),
		key: t.string({ description: "The provider's log key, e.g. Interaction.SignIn.Submit." }),
		at: t.field({ type: 'Date' }),
		success: t.boolean(),
		device: t.string({ nullable: true, description: 'Browser and system.' })
	})
});

const ManagedAccount = schemaBuilder.simpleObject('ManagedAccount', {
	description: "Somebody's login at the identity provider, as the team sees it.",
	fields: (t) => ({
		configured: t.boolean({
			description: 'Whether the deployment can reach the provider; everything else is null without.'
		}),
		username: t.string({ nullable: true }),
		email: t.string({ nullable: true, description: 'The address the login uses.' }),
		hasPassword: t.boolean({ nullable: true }),
		temporaryPasswords: t.boolean({
			nullable: true,
			description:
				'Whether a reset gives a temporary password (the provider can make it expire); a link to choose a new one is mailed otherwise.'
		}),
		isSuspended: t.boolean({ nullable: true }),
		lastSignInAt: t.field({ type: 'Date', nullable: true }),
		createdAt: t.field({ type: 'Date', nullable: true }),
		factors: t.field({ type: [AccountFactor], nullable: true }),
		identities: t.stringList({ nullable: true, description: 'Linked social logins (google, …).' }),
		ssoIdentities: t.stringList({ nullable: true, description: 'Linked single sign-on issuers.' }),
		signIns: t.field({ type: [AccountSignIn], nullable: true })
	})
});

const AccountActionResult = schemaBuilder.simpleObject('AccountActionResult', {
	fields: (t) => ({
		mailSent: t.boolean(),
		resetLinkSent: t.boolean({
			description:
				'Whether a reset mailed a link to choose a new password instead of a temporary password.'
		}),
		mailError: t.string({ nullable: true, description: 'Why the mail service did not send it.' }),
		temporaryPassword: t.string({
			nullable: true,
			description:
				'The new temporary password of a reset, answered this once to read out should the mail not arrive.'
		})
	})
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

const CHANGE_NOTE =
	'Logged with the reason and mailed to the person (ACCOUNT_CHANGED), always. FORBIDDEN for an AI assistant, while impersonating and where the deployment has no Management API credentials; NOT_FOUND unless the caller holds manageAccounts in the conference and looks after the person (the rule of impersonation); CONFLICT when the provider refuses.';

schemaBuilder.queryFields((t) => ({
	canManageAccount: t.field({
		description: "Whether the caller may manage this person's login from this conference.",
		type: 'Boolean',
		args: { conferenceId: t.arg.id({ required: true }), userId: t.arg.id({ required: true }) },
		resolve: (_root, args, ctx) => canManageAccount({ ctx, ...args })
	}),

	managedAccount: t.field({
		description: `What the identity provider holds of the person's login: password, second factors, linked logins, suspension and recent sign-ins (without addresses). Read from the provider on every call, not live. ${CHANGE_NOTE.slice(CHANGE_NOTE.indexOf('FORBIDDEN'))}`,
		type: ManagedAccount,
		args: {
			conferenceId: t.arg.id({ required: true }),
			userId: t.arg.id({ required: true }),
			revision: t.arg.int({
				description: 'Ignored; a new value makes the client ask again after a change.'
			})
		},
		resolve: async (_root, args, ctx) => {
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
	})
}));

schemaBuilder.mutationFields((t) => {
	/** The arguments every change takes: whose login, from which conference, why. */
	const changeArgs = () => ({
		conferenceId: t.arg.id({ required: true }),
		userId: t.arg.id({ required: true }),
		reason: t.arg.string({
			required: true,
			description: 'How the caller made sure it is the person asking, and what they asked for.'
		})
	});
	return {
		resetAccountPassword: t.field({
			description: `Gives the login a new temporary password, which the provider asks to change at the next sign-in, and mails it to the person. CONFLICT unless the provider's password expiration policy is on (nothing changes then). ${CHANGE_NOTE}`,
			type: AccountActionResult,
			args: changeArgs(),
			validate: accountArgsSchema,
			resolve: (_root, args, ctx) => change({ ctx, args, action: { kind: 'PASSWORD_RESET' } })
		}),

		removeAccountFactor: t.field({
			description: `Removes a second factor (a passkey, the authenticator app, the backup codes); removing the last passkey or app removes the backup codes too. ${CHANGE_NOTE}`,
			type: AccountActionResult,
			args: { ...changeArgs(), factorId: t.arg.id({ required: true }) },
			validate: accountArgsSchema,
			resolve: (_root, args, ctx) =>
				change({ ctx, args, action: { kind: 'FACTOR_REMOVED', factorId: args.factorId } })
		}),

		unlinkAccountIdentity: t.field({
			description: `Unlinks a social login (google, apple, …) from the account. ${CHANGE_NOTE}`,
			type: AccountActionResult,
			args: { ...changeArgs(), target: t.arg.string({ required: true }) },
			validate: accountArgsSchema,
			resolve: (_root, args, ctx) =>
				change({ ctx, args, action: { kind: 'IDENTITY_UNLINKED', target: args.target } })
		}),

		setAccountSuspended: t.field({
			description: `Suspends the account (no sign-in anywhere, every session ended) or lifts the suspension. ${CHANGE_NOTE}`,
			type: AccountActionResult,
			args: { ...changeArgs(), suspended: t.arg.boolean({ required: true }) },
			validate: accountArgsSchema,
			resolve: (_root, args, ctx) =>
				change({ ctx, args, action: { kind: args.suspended ? 'SUSPENDED' : 'UNSUSPENDED' } })
		}),

		signOutAccountEverywhere: t.field({
			description: `Ends every session of the account with the tokens of every app. ${CHANGE_NOTE}`,
			type: AccountActionResult,
			args: changeArgs(),
			validate: accountArgsSchema,
			resolve: (_root, args, ctx) => change({ ctx, args, action: { kind: 'SIGNED_OUT' } })
		})
	};
});
