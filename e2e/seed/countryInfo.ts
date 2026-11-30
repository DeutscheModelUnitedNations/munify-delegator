/**
 * Fixtures for the country information (e2e/dashboard/country-information.spec.ts). A conference
 * of its own in PREPARATION with the assignment released: one delegation representing Kenya, its
 * delegate, and a supervisor connected to them. The spec only reads, so reruns update in place.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedDelegation } from '../../src/api/db/seed-data/delegation';
import { makeSeedDelegationMember } from '../../src/api/db/seed-data/delegationMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { seatNations, upsertNationRole } from './conferenceRole';
import { upsertCommittee, upsertConference } from './conference';
import { upsertParticipant } from './participant';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const E2E_COUNTRY_INFO_CONFERENCE_ID = 'e2e00000conference0000024';
export const E2E_COUNTRY_INFO_DELEGATE_ID = 'e2e-countryinfo-delegate';
export const E2E_COUNTRY_INFO_SUPERVISOR_ID = 'e2e-countryinfo-supervisor';
const DELEGATION_ID = 'e2e00000countryinfodeleg01';
const MEMBER_ID = 'e2e00000countryinfomember1';
const COMMITTEE_ID = 'e2e00000countryinfocommit1';
const SUPERVISOR_ROW_ID = 'e2e00000countryinfosuperv1';

const yearsAgo = (years: number) => new Date(Date.UTC(new Date().getFullYear() - years, 0, 1));

export async function seedCountryInfo(db: NodePgDatabase) {
	const conferenceId = E2E_COUNTRY_INFO_CONFERENCE_ID;
	await upsertConference(db, {
		id: conferenceId,
		title: 'E2E Country Information Conference',
		state: 'PREPARATION',
		nations: { KEN: 'KE' }
	});
	await db
		.update(schema.conference)
		.set({ assignmentReleased: true })
		.where(eq(schema.conference.id, conferenceId));

	await upsertUsers(db, [
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: E2E_COUNTRY_INFO_DELEGATE_ID,
			birthday: yearsAgo(17)
		},
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: E2E_COUNTRY_INFO_SUPERVISOR_ID,
			birthday: yearsAgo(40)
		}
	]);

	const committee = await upsertCommittee(
		db,
		conferenceId,
		{ id: COMMITTEE_ID, name: 'E2E Country Committee', abbreviation: 'CTRY' },
		0
	);
	await seatNations(db, committee, ['KEN']);

	const delegation = {
		...makeSeedDelegation({ conferenceId, applied: true }),
		id: DELEGATION_ID,
		entryCode: 'CTRYIN',
		assignedRoleId: await upsertNationRole(db, conferenceId, 'KEN')
	};
	await db
		.insert(schema.delegation)
		.values(delegation)
		.onConflictDoUpdate({ target: schema.delegation.id, set: delegation });
	const delegateParticipantId = await upsertParticipant(
		db,
		conferenceId,
		E2E_COUNTRY_INFO_DELEGATE_ID
	);
	const member = {
		...makeSeedDelegationMember({
			delegationId: DELEGATION_ID,
			conferenceParticipantId: delegateParticipantId,
			isHeadDelegate: true,
			assignedCommitteeId: COMMITTEE_ID
		}),
		id: MEMBER_ID
	};
	await db
		.insert(schema.delegationMember)
		.values(member)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: member });

	const supervisor = {
		id: SUPERVISOR_ROW_ID,
		conferenceParticipantId: await upsertParticipant(
			db,
			conferenceId,
			E2E_COUNTRY_INFO_SUPERVISOR_ID
		),
		plansOwnAttendenceAtConference: false,
		connectionCode: 'CTRYSUPV'
	};
	await db
		.insert(schema.conferenceSupervisor)
		.values(supervisor)
		.onConflictDoUpdate({ target: schema.conferenceSupervisor.id, set: supervisor });
	await db
		.insert(schema.supervision)
		.values({ a: SUPERVISOR_ROW_ID, b: delegateParticipantId })
		.onConflictDoNothing();
}
