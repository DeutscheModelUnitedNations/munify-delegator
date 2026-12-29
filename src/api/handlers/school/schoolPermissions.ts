import { allowed } from '#api/services/authHelper/utils';
import { abilities, type ApiContext } from '#api/rumble';
import { db } from '#api/db/db';
import {
	PARTICIPANT_CARE_ROLES,
	conferenceParticipantWithRegistration,
	hop,
	NOTHING,
	isSystemAdmin,
	isTeamMemberOfConference,
	systemAdmin,
	teamConferenceIds,
	type RuleArgs
} from '#api/services/authHelper/rules';
import { callerFacts, liveWhere } from '#api/services/authHelper/callerFacts';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';

/**
 * The columns everybody reads of every school: its name, where it is and whether it is an
 * Auslandsschule, so applicants can pick it. Schools are shared by every conference; the rest
 * (address, contact, the team's notes) is participant care's (`anyCareTeam`).
 */
const PUBLIC_COLUMNS = {
	id: true,
	createdAt: true,
	updatedAt: true,
	name: true,
	city: true,
	region: true,
	country: true,
	isForeignSchool: true
};

/**
 * Matches every School row for whoever is participant care (project management or participant
 * care) of any conference: schools are shared, and their history across conferences is what
 * tells how long one has been partnered with us.
 */
function anyCareTeam(args: RuleArgs) {
	const ids = teamConferenceIds({ ...args, roles: PARTICIPANT_CARE_ROLES });
	if (ids === undefined) return undefined;
	return isCareTeamSomewhere(ids) ? {} : NOTHING;
}

function isCareTeamSomewhere(ids: ReturnType<typeof teamConferenceIds>) {
	return ids === 'all' || (ids !== undefined && ids.length > 0);
}

/**
 * Matches a School row that a registered participant (`registeredParticipantIn`) or waiting list
 * entrant of a conference where the caller is participant care (project management and participant
 * care) names as their own - the same people `isCaredForUser` reaches.
 */
function schoolOfCaredFor(args: RuleArgs) {
	return hop(
		isTeamMemberOfConference({ ...args, roles: PARTICIPANT_CARE_ROLES }),
		(ofConference) => ({
			OR: [
				{ waitingListEntries: ofConference },
				{ participants: { ...ofConference, ...conferenceParticipantWithRegistration } }
			]
		})
	);
}

/**
 * `schoolOfCaredFor`, as long as nobody outside the caller's conferences names the school: a
 * school is shared by every conference, and deleting it takes it from everybody naming it.
 */
function deletableSchoolOfCaredFor(args: RuleArgs) {
	// a system admin deletes every school anyway
	if (isSystemAdmin(args.ctx)) return undefined;
	const caredFor = schoolOfCaredFor(args);
	const ofConference = isTeamMemberOfConference({ ...args, roles: PARTICIPANT_CARE_ROLES });
	if (!caredFor || !ofConference) return undefined;
	if (caredFor === NOTHING) return NOTHING;
	const elsewhere = { NOT: ofConference };
	return {
		AND: [
			caredFor,
			{ NOT: { waitingListEntries: elsewhere } },
			{ NOT: { participants: elsewhere } }
		]
	};
}

export function registerSchoolAbilities() {
	// System admins read, update and delete every school.
	abilities.school.allow(['read', 'update', 'delete']).when(systemAdmin);
	// Everybody, signed in or not, reads every school's `PUBLIC_COLUMNS`.
	abilities.school.allow('read').when(() => ({ columns: PUBLIC_COLUMNS }));
	// Participant care of any conference reads every school in full.
	abilities.school.allow('read').when(liveWhere(anyCareTeam));
	// It updates the schools of the people of its conferences.
	abilities.school.allow('update').when(liveWhere(schoolOfCaredFor));
	// It deletes those of them nobody outside its conferences names (`deletableSchoolOfCaredFor`).
	abilities.school.allow('delete').when(liveWhere(deletableSchoolOfCaredFor));
}

/** The ids among `ids` of the schools the caller's update ability reaches. */
async function updatableSchoolIds({ ctx, ids }: { ctx: ApiContext; ids: readonly string[] }) {
	const rows = await db.query.school.findMany({
		where: await allowed({
			ctx,
			table: 'school',
			action: 'update',
			where: { id: { in: [...ids] } }
		}),
		columns: { id: true }
	});
	return rows.map((row) => row.id);
}

/** Whether the caller may update the school (`schoolOfCaredFor`). */
export async function canUpdateSchool({ ctx, id }: { ctx: ApiContext; id: string }) {
	return (await updatableSchoolIds({ ctx, ids: [id] })).length === 1;
}

/**
 * Refuses (NOT_FOUND) unless the caller's update ability reaches every school in `ids`:
 * participant care (project management and participant care) reaches the schools the people of
 * its conferences name as their own (`schoolOfCaredFor`).
 */
export async function assertCanUpdateSchools({
	ctx,
	ids
}: {
	ctx: ApiContext;
	ids: readonly string[];
}) {
	const unique = [...new Set(ids)];
	const allowed = await updatableSchoolIds({ ctx, ids: unique });
	if (allowed.length !== unique.length) {
		throw apiError({ code: 'NOT_FOUND', message: m.schoolNotFound() });
	}
}

/**
 * Refuses (NOT_FOUND) unless the caller is participant care of any conference (or a system admin),
 * who see a school's numbers in every conference.
 */
export async function assertCanReadSchoolMetrics(ctx: ApiContext) {
	if (!(await canReadSchoolMetrics(ctx)))
		throw apiError({ code: 'NOT_FOUND', message: m.schoolNotFound() });
}

/** Whether the caller is participant care of any conference (or a system admin). */
export async function canReadSchoolMetrics(ctx: ApiContext) {
	const facts = await callerFacts(ctx);
	return isCareTeamSomewhere(teamConferenceIds({ ctx, facts, roles: PARTICIPANT_CARE_ROLES }));
}
