import { ofParticipants } from '#api/db/participantRows';
import { allowedSql } from '#api/services/authHelper/utils';
import { abilities, type ApiContext } from '#api/rumble';
import {
	PARTICIPANT_CARE_ROLES,
	assertTeamPermission,
	isTeamMemberOfConference,
	systemAdmin,
	hop
} from '#api/services/authHelper/rules';
import { liveWhere } from '#api/services/authHelper/callerFacts';

export function registerSchoolSuggestionAbilities() {
	// System admins read and decide every suggestion and read its variants.
	abilities.schoolSuggestion.allow(['read', 'update']).when(systemAdmin);
	abilities.schoolSuggestionVariant.allow('read').when(systemAdmin);

	// Participant care (project management and participant care) reads and decides the suggestions
	// of its conference's cleanup page, and reads their variants.
	abilities.schoolSuggestion
		.allow(['read', 'update'])
		.when(
			liveWhere((args) => isTeamMemberOfConference({ ...args, roles: PARTICIPANT_CARE_ROLES }))
		);
	abilities.schoolSuggestionVariant.allow('read').when(
		liveWhere((args) => {
			const suggestion = isTeamMemberOfConference({ ...args, roles: PARTICIPANT_CARE_ROLES });
			return hop(suggestion, (suggestion) => ({ suggestion }));
		})
	);
}

/**
 * Refuses analysing a conference's schools for similar names unless the caller holds
 * `manageParticipants` (project management and participant care) in it.
 */
export async function assertCanAnalyzeSchoolSuggestions({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	await assertTeamPermission({ ctx, conferenceId, permission: 'manageParticipants' });
}

/**
 * The applied delegations and single participants of the conference the caller may read, as one
 * SQL `where` per table through their read abilities, for `loadSchoolRows`.
 */
export async function readableSchoolRegistrations({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	const [delegations, singleParticipants] = await Promise.all([
		allowedSql({
			ctx,
			table: 'delegation',
			action: 'read',
			where: { conferenceId, applied: true }
		}),
		allowedSql({
			ctx,
			table: 'singleParticipant',
			action: 'read',
			where: { ...ofParticipants({ conferenceId }), applied: true }
		})
	]);
	return { delegations, singleParticipants };
}

export type ReadableSchoolRegistrations = Awaited<ReturnType<typeof readableSchoolRegistrations>>;
