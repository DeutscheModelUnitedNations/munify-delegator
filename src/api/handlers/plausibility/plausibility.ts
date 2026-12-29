import { queryField, enumType, objectType, type ApiContext } from '#api/rumble';
import { db } from '#api/db/db';
import { ageNoticeFor, findPlausibilityIssues } from './plausibilityService';
import { assertCanReadPlausibility, ownAgeNoticeUser } from './plausibilityPermissions';
import {
	prospectiveSupervisorPeople,
	type ApplicationPeople
} from '#api/services/registration/applicationReadiness';
import { allowed } from '#api/services/authHelper/utils';
import { PROFILE_FIELDS } from '#lib/schemata/userForm';

const AgeIssueEnum = enumType('AgeIssue', {
	description:
		"How someone's age on the first conference day misses the conference's range: `tooYoung`, a participant younger than `participantMinAge`; `tooOld`, one older than `participantMaxAge`, yet younger than `supervisorMinAge`; `shouldBeSupervisor`, one older than `participantMaxAge`, old enough to be a supervisor; `shouldNotBeSupervisor`, a supervisor younger than `supervisorMinAge`.",
	values: ['tooYoung', 'tooOld', 'shouldBeSupervisor', 'shouldNotBeSupervisor']
});

const ProfileFieldEnum = enumType('ProfileField', {
	description: 'A field of the account form (`userFormSchema`), named as the form names it.',
	values: PROFILE_FIELDS
});

export const ApplicationBlockerRef = objectType('ApplicationBlocker', {
	description:
		'A person of an application the plausibility checks find something about, which keeps the application from being sent. Says what is wrong, never the values.',
	fields: {
		userId: 'ID',
		givenName: {
			type: 'PersonName',
			nullable: true,
			description: "The person's given name; null when the caller may not read it."
		},
		familyName: {
			type: 'PersonName',
			nullable: true,
			description: "The person's family name; null when the caller may not read it."
		},
		ageIssue: {
			type: AgeIssueEnum,
			nullable: true,
			description:
				"Their age on the first conference day misses the range for their role: a participant's issue for delegates and single participants, `shouldNotBeSupervisor` for supervisors."
		},
		invalidFields: {
			type: [ProfileFieldEnum],
			description: 'The profile fields the account form refuses, in its order.'
		}
	}
});

/**
 * Resolves an `applicationBlockers` field (`ApplicationBlockerRef`): what keeps an application
 * not sent yet from being sent, with each person as far as the caller may read them. An
 * application that was sent has none to show.
 */
export function resolveApplicationBlockers(
	load: (id: string) => Promise<ApplicationPeople | undefined>
) {
	return async ({ parent, context: ctx }: { parent: { id: string }; context: ApiContext }) =>
		blockersAsReadBy({ ctx, application: await load(parent.id) });
}

/** What keeps the application from being sent, each person as far as the caller may read them. */
async function blockersAsReadBy({
	ctx,
	application
}: {
	ctx: ApiContext;
	application: ApplicationPeople | undefined;
}) {
	if (!application || application.applied || application.blockers.length === 0) return [];
	const readable = await ctx.guarded.user.findMany({
		where: { id: { in: application.blockers.map((blocker) => blocker.userId) } }
	});
	return application.blockers.map((blocker) => {
		const user = readable.find((user) => user.id === blocker.userId);
		return {
			...blocker,
			givenName: user?.givenName ?? null,
			familyName: user?.familyName ?? null
		};
	});
}

/** What an `applicationBlockers` field says about itself. */
export const APPLICATION_BLOCKERS_DESCRIPTION =
	"The people of the application the plausibility checks find something about (a profile the account form refuses, an age outside the conference's range for their role). Sending the application is refused while there are any, unless participant care sends it, who may override them; empty once it was sent.";

const AgeRoleEnum = enumType('AgeRole', {
	values: ['participant', 'supervisor']
});

const AgeNotice = objectType('AgeNotice', {
	description: "The caller's age does not fit the conference's range, and the limits it missed.",
	fields: {
		issue: AgeIssueEnum,
		age: { type: 'Int', description: 'Their age on the first conference day.' },
		participantMinAge: { type: 'Int', nullable: true },
		participantMaxAge: { type: 'Int', nullable: true },
		supervisorMinAge: { type: 'Int', nullable: true }
	}
});

const idsOf = (rows: readonly { id: string }[]) => rows.map(({ id }) => id);

const PlausibilityResult = objectType('PlausibilityResult', {
	fields: {
		tooYoungUsers: ['ID'],
		tooOldUsers: ['ID'],
		shouldBeSupervisor: ['ID'],
		shouldNotBeSupervisor: ['ID'],
		dataMissing: ['ID']
	}
});

queryField('conferencePlausibility', {
	description:
		'Flags, by user id, participants whose age does not fit the role they registered for, plus those whose account data no longer satisfies the registration form. The same findings keep a delegation or single participant from sending their application (`applicationBlockers`); for supervisors they keep them from confirming they attend in person.',
	type: PlausibilityResult,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadPlausibility({ ctx, conferenceId: args.conferenceId });
		const found = await findPlausibilityIssues({
			conferenceId: args.conferenceId,
			readableUsers: async (where) =>
				db.query.user.findMany({
					where: await allowed({ ctx, table: 'user', action: 'read', where })
				})
		});
		return {
			tooYoungUsers: idsOf(found.tooYoungUsers),
			tooOldUsers: idsOf(found.tooOldUsers),
			shouldBeSupervisor: idsOf(found.shouldBeSupervisor),
			shouldNotBeSupervisor: idsOf(found.shouldNotBeSupervisor),
			dataMissing: idsOf(found.dataMissing)
		};
	}
});

queryField('mySupervisorSignupBlockers', {
	description:
		'What would keep the caller from signing up to the conference as a supervisor attending in person (`createConferenceSupervisor`): their profile and `supervisorMinAge`. Empty when nothing does; signing up as not attending is open either way.',
	type: [ApplicationBlockerRef],
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const userId = ownAgeNoticeUser(ctx);
		if (!userId) return [];
		return blockersAsReadBy({
			ctx,
			application: await prospectiveSupervisorPeople({ conferenceId: args.conferenceId, userId })
		});
	}
});

queryField('ageNotice', {
	description:
		"Whether a person's age on the first conference day fits the conference's range for taking part as `role`, for participant care (`myAgeNotice` for one's own); null when it does or no birthday is known.",
	type: AgeNotice,
	nullable: true,
	args: { conferenceId: 'ID', userId: 'ID', role: AgeRoleEnum },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadPlausibility({ ctx, conferenceId: args.conferenceId });
		return ageNoticeFor({
			userId: args.userId,
			conferenceId: args.conferenceId,
			role: args.role
		});
	}
});

queryField('myAgeNotice', {
	description:
		"Whether the caller's age on the first conference day fits the conference's range for taking part as `role`; null when it does or no birthday is known. Registering is not refused by age, but a participant's application cannot be sent with an age outside the range (`applicationBlockers`).",
	type: AgeNotice,
	nullable: true,
	args: { conferenceId: 'ID', role: AgeRoleEnum },
	resolve: async ({ args, context: ctx }) => {
		const userId = ownAgeNoticeUser(ctx);
		if (!userId) return null;
		return ageNoticeFor({ userId, conferenceId: args.conferenceId, role: args.role });
	}
});
