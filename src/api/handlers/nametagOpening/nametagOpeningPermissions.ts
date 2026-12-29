import { abilityBuilder } from '#api/rumble';
import { liveWhere } from '#api/services/authHelper/callerFacts';
import {
	hop,
	isTeamMemberOfConference,
	PARTICIPANT_CARE_ROLES,
	systemAdmin
} from '#api/services/authHelper/rules';

/**
 * Participant care (project management and participant care), who have the search and the
 * participants' cards it leads to, read who just opened their nametag. Nobody but a system admin
 * updates or deletes the rows: `recordNametagOpening` writes the caller's own.
 */
export function registerNametagOpeningAbilities() {
	abilityBuilder.nametagOpening.allow(['read', 'update', 'delete']).when(systemAdmin);
	abilityBuilder.nametagOpening
		.allow('read')
		.when(
			liveWhere((args) =>
				hop(
					isTeamMemberOfConference({ ...args, roles: PARTICIPANT_CARE_ROLES }),
					(conferenceParticipant) => ({ conferenceParticipant })
				)
			)
		);
}
