import { db, schema } from '#api/db/db';
import { sql } from 'drizzle-orm';
import { apiError } from '#api/services/errors';
import { abilityBuilder, type ApiContext } from '#api/rumble';
import {
	assertTeamPermission,
	isOwnUser,
	idIn,
	isTeamMemberOfConference,
	linkedChase,
	PARTICIPANT_CARE_ROLES,
	participatesIn,
	RELEASED_MIRRORED_CONFERENCE,
	systemAdmin
} from '#api/services/authHelper/rules';
import {
	assertAllowed,
	callerAsThemselves,
	callerUserId,
	grantWhere
} from '#api/services/authHelper/utils';
import { callerFacts, liveRule, liveWhere } from '#api/services/authHelper/callerFacts';
import { m } from '#lib/paraglide/messages';
import { whereRows } from '#api/db/whereRows';

/**
 * How far somebody is in their postal registration is for them and participant care. What they
 * confirmed says who is a minor, and the fingerprint of their details gives a birthday or an address
 * away to whoever knows the rest of them.
 */
const WITHOUT_POSTAL_PROGRESS = {
	postalInfoRead: false,
	postalConfirmedDetails: false,
	postalConfirmedOfAge: false,
	// and how far they are in the payment page
	paymentInfoRead: false
};

export function registerConferenceParticipantAbilities() {
	// The linked CHASE mirrors it (`docs/plans/chase-link.md`): only these columns, and people only
	// once the assignment is released.
	abilityBuilder.conferenceParticipant.allow('read').when(
		linkedChase({
			where: { conference: RELEASED_MIRRORED_CONFERENCE },
			// the card number, so CHASE's scanner refuses NSA cards printed before the current one
			columns: { id: true, userId: true, conferenceId: true, nsaCardNumber: true }
		})
	);

	// System admins read, update and delete every participant row.
	abilityBuilder.conferenceParticipant.allow(['read', 'update', 'delete']).when(systemAdmin);

	// Everyone reads their own participant rows (payment, postal, attendance).
	abilityBuilder.conferenceParticipant.allow('read').when((ctx) => grantWhere(isOwnUser(ctx)));

	// Supervisors read those of their students. Supervision links this very row, so only the
	// conference they supervise them in.
	abilityBuilder.conferenceParticipant.allow('read').when(
		liveRule(({ ctx, facts }) => {
			if (!callerUserId(ctx)) return undefined;
			const where = { id: idIn(facts.supervised.map((person) => person.participantId)) };
			return { where, columns: WITHOUT_POSTAL_PROGRESS };
		})
	);

	// Every delegate reads those of their co-delegates.
	abilityBuilder.conferenceParticipant.allow('read').when(
		liveRule(({ ctx, facts }) => {
			if (!callerUserId(ctx)) return undefined;
			const where = { id: idIn(facts.delegationMates.map((mate) => mate.participantId)) };
			return { where, columns: WITHOUT_POSTAL_PROGRESS };
		})
	);

	// Participant care (project management and participant care) reads, updates and deletes the
	// participant rows of its conference.
	abilityBuilder.conferenceParticipant
		.allow(['read', 'update', 'delete'])
		.when(
			liveWhere((args) => isTeamMemberOfConference({ ...args, roles: PARTICIPANT_CARE_ROLES }))
		);
}

/**
 * Refuses (INVALID_INPUT) unless the user is registered in the conference (`participatesIn`) or on
 * its team. About the user, not the caller. Attendance is narrower: it records participants only
 * (`attendanceEntryPermissions.ts`).
 */
async function assertParticipantOrTeamMemberIn({
	conferenceId,
	userId
}: {
	conferenceId: string;
	userId: string;
}) {
	const user = await db.query.user.findFirst({
		where: {
			id: userId,
			OR: [participatesIn({ id: conferenceId }), { teamMember: { conferenceId } }]
		},
		columns: { id: true }
	});
	if (!user) {
		throw apiError({ code: 'INVALID_INPUT', message: m.userNotInConference() });
	}
}

/**
 * Refuses (NOT_FOUND) unless the caller's update ability reaches the participant row `id`:
 * `manageParticipants` (project management and participant care) in its conference.
 */
export async function assertCanUpdateParticipantStatus({
	ctx,
	id
}: {
	ctx: ApiContext;
	id: string;
}) {
	await assertAllowed({ ctx, table: 'conferenceParticipant', action: 'update', id });
}

/** The user a status is addressed to by email; NOT_FOUND for an address without an account. */
async function userIdByEmail(email: string) {
	// the scalar lowercases; addresses stored before it did may still carry capitals
	const user = await db.query.user.findFirst({
		where: { RAW: (user) => sql`lower(${user.email}) = ${email}` },
		columns: { id: true }
	});
	if (!user) throw apiError({ code: 'NOT_FOUND', message: m.userNotFound() });
	return user.id;
}

/** Where `upsertConferenceParticipant` writes: an existing row, or a new one for the user. */
export type ParticipantStatusTarget = { existingId: string } | { userId: string };

/**
 * Refuses unless the caller may write a participant's status where the arguments point, and
 * resolves where that is. By `id`, the row has to be in `conferenceId` and updatable by the caller
 * (NOT_FOUND). By user id or email, the caller has to hold `manageParticipants` (project
 * management and participant care) in the conference before anything is looked up, so the lookups
 * (does this address have an account) answer nobody else; then the person's row there is the
 * target, or, for a person without one, a new row, if they take part in the conference or are on
 * its team (INVALID_INPUT otherwise).
 */
export async function assertCanUpsertParticipantStatus({
	ctx,
	args
}: {
	ctx: ApiContext;
	args: {
		id?: string | null;
		conferenceId: string;
		userId?: string | null;
		userEmail?: string | null;
	};
}): Promise<ParticipantStatusTarget> {
	ctx.mustBeLoggedIn();
	const { conferenceId } = args;
	if (args.id) {
		await assertAllowed({
			ctx,
			table: 'conferenceParticipant',
			action: 'update',
			id: args.id,
			options: {
				extra: whereRows({ table: schema.conferenceParticipant, filter: { conferenceId } })
			}
		});
		return { existingId: args.id };
	}
	await assertTeamPermission({ ctx, conferenceId, permission: 'manageParticipants' });
	const userId = args.userId ?? (args.userEmail ? await userIdByEmail(args.userEmail) : undefined);
	if (!userId) throw apiError({ code: 'INVALID_INPUT', message: m.participantStatusNeedsUser() });

	const existing = await db.query.conferenceParticipant.findFirst({
		where: { conferenceId, userId },
		columns: { id: true }
	});
	if (existing) return { existingId: existing.id };
	await assertParticipantOrTeamMemberIn({ conferenceId, userId });
	return { userId };
}

/**
 * Refuses the bulk attendance toggle unless the caller holds `manageParticipants` (project
 * management and participant care) in the conference.
 */
export async function assertCanSetAttendanceForAll({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	await assertTeamPermission({ ctx, conferenceId, permission: 'manageParticipants' });
}

/**
 * Refuses (NOT_FOUND) unless the caller may set the school of the participant row: by `id`, a row
 * of the conference they may update (`manageParticipants`: project management and participant
 * care); without, their own row in the conference, which the team and the waiting list do not
 * have. Returns the row's id.
 */
export async function assertCanSetParticipantSchool({
	ctx,
	args
}: {
	ctx: ApiContext;
	args: { conferenceId: string; id?: string | null };
}) {
	if (args.id) {
		await assertAllowed({
			ctx,
			table: 'conferenceParticipant',
			action: 'update',
			id: args.id,
			options: {
				extra: whereRows({
					table: schema.conferenceParticipant,
					filter: { conferenceId: args.conferenceId }
				})
			}
		});
		return { participantId: args.id };
	}
	const own = await db.query.conferenceParticipant.findFirst({
		where: { conferenceId: args.conferenceId, userId: ctx.mustBeLoggedIn().sub },
		columns: { id: true }
	});
	if (!own) throw apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() });
	return { participantId: own.id };
}

/** The person's participant row in the conference; NOT_FOUND for somebody without one. */
export async function partIn({ conferenceId, userId }: { conferenceId: string; userId: string }) {
	const participant = await db.query.conferenceParticipant.findFirst({
		where: { conferenceId, userId },
		columns: { id: true }
	});
	if (!participant) throw apiError({ code: 'NOT_FOUND', message: m.userNotInConference() });
	return { participantId: participant.id };
}

/**
 * The caller's own participant row in the conference, whose postal registration or payment page
 * they go through.
 * FORBIDDEN for an AI assistant and for whoever impersonates, who confirm nothing for somebody
 * else; NOT_FOUND for a caller without a part in it.
 */
export async function assertCanUpdatePostalProgress({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	ctx.mustBeLoggedIn();
	const userId = callerAsThemselves(ctx);
	if (!userId) throw apiError({ code: 'FORBIDDEN', message: m.postalGuideOnlyOwn() });
	return partIn({ conferenceId, userId });
}

/**
 * The participant rows whose documents the caller may say are in the post: their own and those of
 * the people they supervise in the conference. Without `participantIds`, their own. FORBIDDEN for an
 * AI assistant and for whoever impersonates, and for a row that is neither (it may not be named
 * apart from one that does not exist); NOT_FOUND for a caller without a part in the conference.
 */
export async function assertCanReportPostalSent({
	ctx,
	conferenceId,
	participantIds
}: {
	ctx: ApiContext;
	conferenceId: string;
	participantIds?: readonly string[] | null;
}) {
	ctx.mustBeLoggedIn();
	const userId = callerAsThemselves(ctx);
	if (!userId) throw apiError({ code: 'FORBIDDEN', message: m.postalGuideOnlyOwn() });
	const own = await db.query.conferenceParticipant.findFirst({
		where: { conferenceId, userId },
		columns: { id: true }
	});
	if (!participantIds) {
		if (!own) throw apiError({ code: 'NOT_FOUND', message: m.userNotInConference() });
		return { participantIds: [own.id], reporterId: userId };
	}
	const facts = await callerFacts(ctx);
	const allowed = new Set([
		...(own ? [own.id] : []),
		...facts.supervised
			.filter((person) => person.conferenceId === conferenceId)
			.map((person) => person.participantId)
	]);
	if (!participantIds.every((id) => allowed.has(id))) {
		throw apiError({ code: 'FORBIDDEN', message: m.postalSentOnlyOwnOrStudents() });
	}
	return { participantIds: [...new Set(participantIds)], reporterId: userId };
}
