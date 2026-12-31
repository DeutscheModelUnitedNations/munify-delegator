import { abilities } from '#api/rumble';

/**
 * The tables that only link two others (`through` in `relations.ts`). rumble shows a related row
 * only to whoever may read the linking row too, and hides all of them where no rule allows it.
 * These hold nothing but the two ids and are no part of the API, so whoever may read both ends may
 * read the link: what a relation shows is decided by the rules of the tables it leads to.
 */
export function registerLinkTableAbilities() {
	abilities.attendanceSessionToSurveyOption.allow('read');
	abilities.calendarDayToCalendarTrack.allow('read');
	abilities.calendarEntryToCalendarTrack.allow('read');
	abilities.calendarEntryToSurveyOption.allow('read');
	abilities.calendarTrackToCommittee.allow('read');
	abilities.calendarTrackToConferenceRole.allow('read');
	abilities.committeeToRole.allow('read');
	abilities.participantLink.allow('read');
	abilities.singleParticipantRoleWish.allow('read');
	abilities.supervision.allow('read');
}
