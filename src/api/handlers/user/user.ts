import { validated, toDate } from '#api/services/argSchemas';
import {
	queryField,
	mutationField,
	implementObject,
	implementQuery,
	objectType,
	databaseEnum,
	type ApiContext
} from '#api/rumble';
import { schema } from '#api/db/db';
import { sql } from 'drizzle-orm';
import { whereRows } from '#api/db/whereRows';
import { identityOf } from '#api/handlers/auth/authService';
import { oidcIdentityFields } from '#api/handlers/auth/oidcIdentityFields';
import { scanUserForDuplicatesInBackground } from '#api/handlers/possibleDuplicate/possibleDuplicateService';
import {
	completePaymentGuide,
	completePostalGuide,
	countConferenceParticipations,
	profileArgsSchema,
	removeParticipation,
	updateUser,
	type UserChanges
} from './userService';
import {
	assertCanChangeIdentity,
	assertCanCompletePostalGuide,
	assertCanImpersonate,
	assertCanManageUser,
	assertCanUpdateNewsletterPreferences,
	assertCanUpdateUser,
	canImpersonate,
	canManageUser,
	identityLocked,
	participationCountReadable,
	deletableParticipation,
	registerUserAbilities
} from './userPermissions';
import { impersonationConfigured, startImpersonation, stopImpersonation } from './impersonation';
import { RETURN_TO_MAX_LENGTH } from './impersonationReturn';
import { z } from 'zod';
import { requestBatch } from '#api/services/requestBatch';

registerUserAbilities();

/**
 * The conference count of every user a request asks for in one turn (a board of applications, a
 * participants list): two count queries and one permission query for all of them, the count only
 * where the caller may read it (`participationCountReadable`), else null.
 */
const participationCountOf = requestBatch<ApiContext, number | null>(async ({ ctx, keys }) => {
	const [readable, counts] = await Promise.all([
		participationCountReadable({ ctx, ids: keys }),
		countConferenceParticipations(keys)
	]);
	return new Map(keys.map((id) => [id, readable.has(id) ? (counts.get(id) ?? 0) : null]));
});

const genderEnum = databaseEnum('gender');
const foodPreferenceEnum = databaseEnum('foodPreference');

const UserRef = implementObject({
	table: 'user',
	// by name and email, never by contact details, the address or notes; by id too, which is how a
	// past search in the command palette comes back
	search: { columns: ['givenName', 'familyName', 'email', 'id'] },
	fields: (t) => ({
		conferenceParticipationsCount: t.field({
			description:
				'How many conferences this person actually took part in - registrations that never got a seat do not count (a supervisor counts where someone they supervise got one), which is what makes this a useful "is this a returning participant" signal in the admin UI. Null unless the caller is the person or has them in their care (participant care and project management of a conference they take part or wait in, system admins).',
			type: 'Int',
			nullable: true,
			resolve: async ({ parent: user, context: ctx }) =>
				(await participationCountOf({ ctx, key: user.id })) ?? null
		})
	})
});
implementQuery({ table: 'user' });
mutationField('unregisterParticipant', {
	description:
		"Removes every trace of a user's participation in one conference - delegation membership, single participant entry, supervisor entry and participant status - while leaving the user account itself alone. Each delete carries its own ability filter, so a caller who may remove one kind of participation but not another removes only what they are allowed to. NOT_FOUND when the user takes no part in the conference.",
	type: UserRef,
	args: { userId: 'ID', conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await removeParticipation({
			userId: args.userId,
			conferenceId: args.conferenceId,
			deletable: await deletableParticipation({
				ctx,
				userId: args.userId,
				conferenceId: args.conferenceId
			})
		});

		return args.userId;
	}
});

/** Changes a user the caller manages (participant care), past the self-service rules. */
async function manageUser({
	ctx,
	id,
	changes
}: {
	ctx: ApiContext;
	id: string;
	changes: UserChanges;
}) {
	await assertCanManageUser({ ctx, id });
	await updateUser({ where: whereRows({ table: schema.user, filter: { id } }), changes });
}

/** Name and birthday, which a profile update and management's corrections both take. */
const identityArgs = {
	givenName: { type: 'PersonName', nullable: true },
	familyName: { type: 'PersonName', nullable: true },
	birthday: { type: 'Date', nullable: true }
} as const;

mutationField('updateUser', {
	description:
		"Changes the given fields of a profile; the others stay as they are. `null` clears the apartment or the pronouns, and leaves every field a profile always has as it is. The fields are judged by the rules the profile forms use (INVALID_INPUT). Everybody changes their own profile, a system admin anybody's; NOT_FOUND otherwise. Once registered for a conference, a person no longer gives themselves another name or birthday (FORBIDDEN): the team does (`updateUsersIdentityInfo`).",
	type: UserRef,
	args: {
		id: 'ID',
		...identityArgs,
		phone: { type: 'PhoneNumber', nullable: true },
		address: { type: 'AddressInput', nullable: true },
		apartment: { type: 'String', nullable: true },
		gender: { type: genderEnum, nullable: true },
		pronouns: { type: 'String', nullable: true },
		foodPreference: { type: foodPreferenceEnum, nullable: true },
		emergencyContacts: { type: 'String', nullable: true },
		wantsToReceiveGeneralInformation: { type: 'Boolean', nullable: true },
		wantsJoinTeamInformation: { type: 'Boolean', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const { id, changes } = validated({ args: sent, whole: profileArgsSchema });
		await assertCanUpdateUser({ ctx, id });
		await assertCanChangeIdentity({ ctx, id, changes });
		await updateUser({ where: whereRows({ table: schema.user, filter: { id } }), changes });

		// a completed or changed profile may now look like an account from before
		scanUserForDuplicatesInBackground(id);

		return id;
	}
});

mutationField('updateUsersNewsletterPreferences', {
	description:
		'Newsletter opt-ins, addressed by email rather than id. Opting out works without a session, because this backs the unsubscribe link in outgoing mail; opting in is consent, so only the account itself may give it. Answers `true` whether or not the address exists, so the unsubscribe page cannot be used to find out who has an account.',
	type: 'Boolean',
	args: {
		email: 'EmailAddress',
		wantsToReceiveGeneralInformation: { type: 'Boolean', nullable: true },
		wantsJoinTeamInformation: { type: 'Boolean', nullable: true }
	},
	resolve: async ({ args, context: ctx }) => {
		assertCanUpdateNewsletterPreferences({ ctx, args });
		await updateUser({
			// the scalar lowercases; addresses stored before it did may still carry capitals
			where: sql`lower(${schema.user.email}) = ${args.email}`,
			changes: {
				wantsToReceiveGeneralInformation: args.wantsToReceiveGeneralInformation ?? undefined,
				wantsJoinTeamInformation: args.wantsJoinTeamInformation ?? undefined
			}
		});
		return true;
	}
});

mutationField('updateUsersGlobalNotes', {
	description:
		"Replaces the care team's notes about a participant, kept separate so they are never part of a self-service update. For participant care of a conference the person takes part in or waits for; NOT_FOUND otherwise.",
	type: UserRef,
	args: { id: 'ID', globalNotes: 'String' },
	resolve: async ({ args, context: ctx }) => {
		await manageUser({ ctx, id: args.id, changes: { globalNotes: args.globalNotes } });

		return args.id;
	}
});

mutationField('updateUsersIdentityInfo', {
	description:
		'Name and birthday corrections by participant care of a conference the person takes part in or waits for (NOT_FOUND otherwise); each field is optional and left as it is when absent or null.',
	type: UserRef,
	args: { id: 'ID', ...identityArgs },
	resolve: async ({ args, context: ctx }) => {
		await manageUser({
			ctx,
			id: args.id,
			changes: {
				givenName: args.givenName ?? undefined,
				familyName: args.familyName ?? undefined,
				birthday: toDate(args.birthday ?? undefined)
			}
		});

		// a corrected identity may now look like an account from before
		scanUserForDuplicatesInBackground(args.id);

		return args.id;
	}
});

queryField('ownIdentityLocked', {
	description:
		"Whether the caller's name and birthday can only be changed by the team, as they are registered for a conference (`updateUser` refuses another value; a field still empty may be filled in). False for system admins and without a session.",
	type: 'Boolean',
	resolve: async ({ context: ctx }) => {
		const userId = ctx.oidc.user?.sub;
		return !!userId && !ctx.hasRole('admin') && (await identityLocked(userId));
	}
});

queryField('canCorrectIdentity', {
	description:
		'Whether `updateUsersIdentityInfo` would let the caller correct this person, for showing the button.',
	type: 'Boolean',
	args: { userId: 'ID' },
	resolve: ({ args, context: ctx }) => canManageUser({ ctx, id: args.userId })
});

mutationField('completePostalGuide', {
	description:
		'The caller watched the guide to sending their postal documents to its end, so they may skip it from now on (`User.postalGuideCompletedAt`, which keeps the first time). FORBIDDEN for an AI assistant and while impersonating.',
	type: UserRef,
	resolve: async ({ context: ctx }) => {
		const id = assertCanCompletePostalGuide(ctx);
		await completePostalGuide(id);

		return id;
	}
});

mutationField('completePaymentGuide', {
	description:
		'The caller watched the guide to transferring the fee to its end, so they may skip it from now on (`User.paymentGuideCompletedAt`, which keeps the first time). FORBIDDEN for an AI assistant and while impersonating.',
	type: UserRef,
	resolve: async ({ context: ctx }) => {
		const id = assertCanCompletePostalGuide(ctx);
		await completePaymentGuide(id);

		return id;
	}
});

mutationField('startImpersonation', {
	description:
		"Acts as `targetUserId` from the next request on, until `stopImpersonation`, the session ends or the impersonation token expires. The provider issues the target's tokens through a token exchange that names the caller as their actor (`act`), and the OIDC library keeps them next to the caller's own session and checks them against it on every request. Whether the caller may still impersonate the target is checked on every request too (`impersonationHandle` in `userPermissions.ts`). `returnTo` is the page the caller starts from (path, query and hash on this site), which `stopImpersonation` answers again. Answers the conference whose overview to open as the target: the one `returnTo` is inside of, when the target takes part in it or waits on its waiting list; null for the target's dashboard. FORBIDDEN when the caller may not or already impersonates somebody, or the deployment is not set up for it; CONFLICT when the provider refuses the exchange.",
	type: 'ID',
	nullable: true,
	args: { targetUserId: 'ID', returnTo: { type: 'String', nullable: true } },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { returnTo: z.string().max(RETURN_TO_MAX_LENGTH).nullish() }
		});
		const { actorId } = await assertCanImpersonate({ ctx, targetId: args.targetUserId });
		return startImpersonation({
			event: ctx.event,
			actorId,
			targetId: args.targetUserId,
			returnTo: args.returnTo
		});
	}
});

mutationField('stopImpersonation', {
	description:
		"Puts the caller back in their own session; outside an impersonation nothing changes. Answers the page the impersonation was started from (`startImpersonation`'s `returnTo`, a path on this site), or null for the dashboard: when none was given, or the impersonation ended otherwise before (expired, revoked, signed out).",
	type: 'String',
	nullable: true,
	resolve: ({ context: ctx }) =>
		stopImpersonation({
			event: ctx.event,
			actorId: ctx.oidc.impersonator?.sub,
			targetId: ctx.oidc.user?.sub
		})
});

const ImpersonationUser = objectType('ImpersonationUser', { fields: oidcIdentityFields });

const ImpersonationStatus = objectType('ImpersonationStatus', {
	fields: {
		isImpersonating: 'Boolean',
		originalUser: { type: ImpersonationUser, nullable: true },
		impersonatedUser: { type: ImpersonationUser, nullable: true }
	}
});

queryField('canImpersonateUser', {
	description:
		'Whether `startImpersonation` would let the caller act as this user, for showing the button.',
	type: 'Boolean',
	args: { targetUserId: 'ID' },
	resolve: async ({ args, context: ctx }) =>
		impersonationConfigured() && (await canImpersonate({ ctx, targetId: args.targetUserId }))
});

queryField('impersonationStatus', {
	description: 'Whether the caller is acting as somebody else, and if so who both are.',
	type: ImpersonationStatus,
	resolve: ({ context: ctx }) => {
		const { user, impersonator } = ctx.oidc;
		if (!user || !impersonator) {
			return { isImpersonating: false, originalUser: null, impersonatedUser: null };
		}
		return {
			isImpersonating: true,
			originalUser: identityOf(impersonator),
			impersonatedUser: identityOf(user)
		};
	}
});
