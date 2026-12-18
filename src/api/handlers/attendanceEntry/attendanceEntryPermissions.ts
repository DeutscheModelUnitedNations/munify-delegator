import { db } from '#api/db/db';
import { type ApiContext, abilityBuilder } from '#api/rumble';
import {
	assertTeamPermission,
	isOwnParticipation,
	isTeamMemberOfConference,
	PARTICIPANT_CARE_ROLES,
	systemAdmin,
	teamConference,
	hop
} from '#api/services/authHelper/rules';
import { liveWhere } from '#api/services/authHelper/callerFacts';
import { m } from '#lib/paraglide/messages';
import { apiError } from '#api/services/errors';
import { scanSubjectProblem } from './scanSubject';
import { actingUserId } from '#api/services/authHelper/utils';

/** The abilities of attendance entries and of the sessions they are recorded in. */
export function registerAttendanceEntryAbilities() {
	abilityBuilder.attendanceEntry.allow(['read', 'update', 'delete']).when(systemAdmin);

	// Everyone reads their own attendance entries.
	abilityBuilder.attendanceEntry.allow('read').when(liveWhere(isOwnParticipation));

	// Every team member reads those of their conference.
	abilityBuilder.attendanceEntry.allow('read').when(
		liveWhere((args) => {
			const conferenceParticipant = isTeamMemberOfConference(args);
			return hop(conferenceParticipant, (conferenceParticipant) => ({ conferenceParticipant }));
		})
	);

	// Participant care (project management and participant care) updates and deletes them.
	abilityBuilder.attendanceEntry.allow(['update', 'delete']).when(
		liveWhere((args) => {
			const conferenceParticipant = isTeamMemberOfConference({
				...args,
				roles: PARTICIPANT_CARE_ROLES
			});
			return hop(conferenceParticipant, (conferenceParticipant) => ({ conferenceParticipant }));
		})
	);

	// Every team member reads their conference's sessions. Nobody but a system admin updates or
	// deletes them through the ability: starting, renaming and ending go through
	// `assertCanStartAttendanceSession` / `assertCanManageAttendanceSession`.
	abilityBuilder.attendanceSession.allow(['read', 'update', 'delete']).when(systemAdmin);
	abilityBuilder.attendanceSession.allow('read').when(liveWhere(isTeamMemberOfConference));
}

/**
 * Refuses unless the caller holds `manageParticipants` (project management and participant care) in
 * the conference. The survey options the session expects being the conference's is the database's
 * check (`attendance_session_to_survey_option_same_conference`).
 */
export async function assertCanStartAttendanceSession({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	await assertTeamPermission({ ctx, conferenceId, permission: 'manageParticipants' });
}

/**
 * Refuses unless the session exists in a conference where the caller holds `manageParticipants`
 * (project management and participant care), who end and rename sessions. Returns its conference id.
 */
export async function assertCanManageAttendanceSession({
	ctx,
	sessionId
}: {
	ctx: ApiContext;
	sessionId: string;
}) {
	const session = await db.query.attendanceSession.findFirst({
		where: {
			id: sessionId,
			conference: await teamConference({ ctx, permission: 'manageParticipants' })
		},
		columns: { conferenceId: true }
	});
	if (!session) {
		throw apiError({ code: 'NOT_FOUND', message: m.sessionNotFound() });
	}
	return { conferenceId: session.conferenceId };
}

/** Refuses (INVALID_INPUT) unless the session belongs to the conference, e.g. the one a scan is recorded for. */
export async function assertSessionOfConference({
	sessionId,
	conferenceId
}: {
	sessionId: string;
	conferenceId: string;
}) {
	const session = await db.query.attendanceSession.findFirst({
		where: { id: sessionId, conferenceId },
		columns: { id: true }
	});
	if (!session) {
		throw apiError({ code: 'INVALID_INPUT', message: m.sessionNotInConference() });
	}
}

/**
 * Refuses (INVALID_INPUT) unless the scanned user is registered in the conference as delegate,
 * single participant or supervisor. A team member is shown by the scanner but never recorded: they
 * have no participant row to record attendance on.
 */
async function assertParticipantToScan({
	conferenceId,
	subjectId
}: {
	conferenceId: string;
	subjectId: string;
}) {
	const subject = await db.query.user.findFirst({
		where: { id: subjectId },
		columns: { id: true },
		with: {
			delegationMemberships: { where: { participant: { conferenceId } }, columns: { id: true } },
			singleParticipant: { where: { participant: { conferenceId } }, columns: { id: true } },
			conferenceSupervisor: { where: { participant: { conferenceId } }, columns: { id: true } },
			teamMember: { where: { conferenceId }, columns: { id: true } }
		}
	});
	const problem = scanSubjectProblem(subject);
	if (problem) throw apiError({ code: 'INVALID_INPUT', message: SCAN_PROBLEMS[problem]() });
}

const SCAN_PROBLEMS = {
	teamMember: () => m.teamMembersAreNotScanned(),
	notInConference: () => m.userNotInConference()
};

/**
 * Refuses unless the caller is on the conference's team (any role: the scanner is on every team
 * member's dashboard) and the scanned user takes part in it (`assertParticipantToScan`); the session
 * belonging to it is the database's check (`attendance_entry_same_conference`). Returns the
 * caller's user id, who is recorded as the scanner.
 */
export async function assertCanCreateAttendanceEntry({
	ctx,
	args
}: {
	ctx: ApiContext;
	args: { userId: string; conferenceId: string; sessionId: string };
}) {
	await assertTeamPermission({ ctx, conferenceId: args.conferenceId, permission: 'useTeamTools' });
	await assertParticipantToScan({ conferenceId: args.conferenceId, subjectId: args.userId });
	return { callerId: actingUserId(ctx) };
}

/**
 * Refuses (FORBIDDEN) unless the caller holds `manageParticipants` in the conference: the
 * entrance's figures name no one, but they are participant care's.
 */
export async function assertCanReadEntranceSummary({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	await assertTeamPermission({ ctx, conferenceId, permission: 'manageParticipants' });
}
