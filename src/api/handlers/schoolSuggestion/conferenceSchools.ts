import { objectType, type ApiContext } from '#api/rumble';
import { schoolRows } from './conferenceAggregates';
import { loadSchoolRegistrations } from './schoolSuggestions';
import { readableSchoolRegistrations } from './schoolSuggestionPermissions';

/** A row of the school overview, `Conference.schools`. */
export const ConferenceSchools = objectType('ConferenceSchools', {
	fields: {
		schoolId: 'ID',
		school: { type: 'String', description: "The school's name" },
		delegationCount: 'Int',
		delegationMembers: 'Int',
		singleParticipants: 'Int',
		sumParticipants: 'Int'
	}
});

/** The applied people of a conference the caller may read, counted per school. */
export async function schoolsOfConference(args: { ctx: ApiContext; conferenceId: string }) {
	return schoolRows(await loadSchoolRegistrations(await readableSchoolRegistrations(args)));
}
