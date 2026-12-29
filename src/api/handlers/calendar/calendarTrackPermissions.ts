import { abilities, type ApiContext } from '#api/rumble';
import { db } from '#api/db/db';
import {
	PARTICIPANT_CARE_ROLES,
	assertTeamPermission,
	isTeamMemberOfConference,
	systemAdmin
} from '#api/services/authHelper/rules';
import { liveWhere } from '#api/services/authHelper/callerFacts';
import { assertAllowed, allowed } from '#api/services/authHelper/utils';
import { calendarConference } from './calendarDayPermissions';
import { assertFindFirstExists } from '#api/services/rows';

export function registerCalendarTrackAbilities() {
	abilities.calendarTrack.allow('read').when(liveWhere(calendarConference));
	abilities.calendarTrack.allow(['read', 'update', 'delete']).when(systemAdmin);

	abilities.calendarTrack
		.allow(['update', 'delete'])
		.when(
			liveWhere((args) => isTeamMemberOfConference({ ...args, roles: PARTICIPANT_CARE_ROLES }))
		);
}

/**
 * Refuses (FORBIDDEN) unless the caller holds `manageParticipants` (project management and
 * participant care) in the conference. Triggers check that the named days, committees and roles
 * are that conference's (INVALID_INPUT).
 */
export async function assertCanCreateCalendarTrack({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	await assertTeamPermission({ ctx, conferenceId, permission: 'manageParticipants' });
}

/**
 * Refuses (NOT_FOUND) unless the caller's update ability reaches the track: `manageParticipants`
 * (project management and participant care) in its conference.
 */
export async function assertCanUpdateCalendarTrack({ ctx, id }: { ctx: ApiContext; id: string }) {
	await db.query.calendarTrack
		.findFirst({
			where: await allowed({ ctx, table: 'calendarTrack', action: 'update', where: { id } }),
			columns: { id: true }
		})
		.then(assertFindFirstExists);
}

/**
 * Refuses (NOT_FOUND) unless the caller's delete ability reaches the track: `manageParticipants`
 * (project management and participant care) in its conference.
 */
export async function assertCanDeleteCalendarTrack({ ctx, id }: { ctx: ApiContext; id: string }) {
	await assertAllowed({ ctx, table: 'calendarTrack', action: 'delete', id });
}
