import { allowed } from '#api/services/authHelper/utils';
import { abilities, type ApiContext } from '#api/rumble';
import { db } from '#api/db/db';
import {
	PARTICIPANT_CARE_ROLES,
	isOwnParticipation,
	isTeamMemberOfConference,
	systemAdmin,
	hop
} from '#api/services/authHelper/rules';
import { liveWhere } from '#api/services/authHelper/callerFacts';
import { assertCanManageCalendarDay, calendarConference } from './calendarDayPermissions';
import { assertFindFirstExists } from '#api/services/rows';

export function registerCalendarEntryAbilities() {
	abilities.calendarEntry.allow(['read', 'update', 'delete']).when(systemAdmin);

	// Readers of the schedule see an entry when it has no survey options, or when they picked one
	// of them; the team sees every entry.
	abilities.calendarEntry.allow('read').when(
		liveWhere((args) => {
			const calendarDay = calendarConference(args);
			return hop(calendarDay, (calendarDay) => ({ NOT: { surveyOptions: true }, calendarDay }));
		})
	);

	abilities.calendarEntry.allow('read').when(
		liveWhere((args) => {
			const own = isOwnParticipation(args);
			const calendarDay = calendarConference(args);
			return own && calendarDay
				? { surveyOptions: { surveyAnswers: own }, calendarDay }
				: undefined;
		})
	);

	abilities.calendarEntry.allow('read').when(
		liveWhere((args) => {
			const calendarDay = isTeamMemberOfConference(args);
			return hop(calendarDay, (calendarDay) => ({ calendarDay }));
		})
	);

	abilities.calendarEntry.allow(['update', 'delete']).when(
		liveWhere((args) => {
			const calendarDay = isTeamMemberOfConference({ ...args, roles: PARTICIPANT_CARE_ROLES });
			return hop(calendarDay, (calendarDay) => ({ calendarDay }));
		})
	);
}

/**
 * Refuses (NOT_FOUND) unless the caller holds `manageParticipants` (project management and
 * participant care) in the day's conference. Triggers check that the named tracks, place and survey
 * options are that conference's and the tracks run on the day (INVALID_INPUT).
 */
export async function assertCanCreateCalendarEntry({
	ctx,
	calendarDayId
}: {
	ctx: ApiContext;
	calendarDayId: string;
}) {
	await assertCanManageCalendarDay({ ctx, calendarDayId });
}

/**
 * Refuses (NOT_FOUND) unless the caller's update ability reaches the entry: `manageParticipants`
 * (project management and participant care) in its conference. A trigger keeps a moved entry in
 * its conference.
 */
export async function assertCanUpdateCalendarEntry({ ctx, id }: { ctx: ApiContext; id: string }) {
	await db.query.calendarEntry
		.findFirst({
			where: await allowed({ ctx, table: 'calendarEntry', action: 'update', where: { id } }),
			columns: { id: true }
		})
		.then(assertFindFirstExists);
}
