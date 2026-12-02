/**
 * Fixtures for seating people from the waiting list (e2e/team/waiting-list-seats.spec.ts).
 *
 * A separate conference in preparation with the assignment released, because the specs seat
 * people. Every run resets it to the state below. It has one custom role, the press, with three
 * places:
 * - Rita: a rejected single applicant, on the waiting list with her school
 * - Dieter: a rejected delegate (his delegation got no role), on the waiting list
 * - Paula: holds the press role already
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, inArray } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedDelegation } from '../../src/api/db/seed-data/delegation';
import { makeSeedDelegationMember } from '../../src/api/db/seed-data/delegationMember';
import { makeSeedSingleParticipant } from '../../src/api/db/seed-data/singleParticipant';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertParticipant } from './participant';
import { upsertTeamMember } from './teamMember';
import { COMPLETE_PROFILE, upsertUsers } from './user';
import { upsertConference } from './conference';

export const E2E_WAITING_SEATS_CONFERENCE_ID = 'e2e00000conference0000025';
export const E2E_WAITING_SEATS_PARTICIPANT_CARE_ID = 'e2e-waiting-seats-pc';
export const E2E_WAITING_SEATS_PRESS_ROLE_ID = 'e2e00000waitingseatsrole01';
const SCHOOL_ID = 'e2e00000waitingseatsschool';
export const E2E_WAITING_SEATS_SCHOOL = 'E2E Schule Warteliste';
const DELEGATION_ID = 'e2e00000waitingseatsdeleg1';

export const E2E_WAITING_SEATS_PEOPLE = {
	rejectedSingle: { id: 'e2e-waiting-seats-rita', given: 'Rita', family: 'Rejected' },
	rejectedDelegate: { id: 'e2e-waiting-seats-dieter', given: 'Dieter', family: 'Rejected' },
	roleHolder: { id: 'e2e-waiting-seats-paula', given: 'Paula', family: 'Press' }
} as const;

export async function seedWaitingListSeats(db: NodePgDatabase) {
	const { id: conferenceId } = await upsertConference(db, {
		id: E2E_WAITING_SEATS_CONFERENCE_ID,
		title: 'E2E Waiting List Seats Conference',
		state: 'PREPARATION',
		nations: {}
	});
	await db
		.update(schema.conference)
		.set({ assignmentReleased: true, assignmentReleasedAt: new Date() })
		.where(eq(schema.conference.id, conferenceId));

	const role = {
		id: E2E_WAITING_SEATS_PRESS_ROLE_ID,
		conferenceId,
		kind: 'CUSTOM' as const,
		name: 'E2E Presse',
		description: 'Berichtet über die Konferenz',
		seatAmount: 3
	};
	await db
		.insert(schema.conferenceRole)
		.values(role)
		.onConflictDoUpdate({ target: schema.conferenceRole.id, set: role });

	const school = { id: SCHOOL_ID, name: E2E_WAITING_SEATS_SCHOOL };
	await db
		.insert(schema.school)
		.values(school)
		.onConflictDoUpdate({ target: schema.school.id, set: school });

	await upsertUsers(db, [
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: E2E_WAITING_SEATS_PARTICIPANT_CARE_ID,
			givenName: 'E2E',
			familyName: 'WaitingSeatsCare'
		},
		...Object.values(E2E_WAITING_SEATS_PEOPLE).map((x) => ({
			...makeSeedUser(),
			id: x.id,
			givenName: x.given,
			familyName: x.family
		}))
	]);
	await upsertTeamMember(
		db,
		conferenceId,
		E2E_WAITING_SEATS_PARTICIPANT_CARE_ID,
		'PARTICIPANT_CARE'
	);

	await seedWaitingListSeatsRegistrations(db, conferenceId);
}

/** The registrations and waiting list entries described at the top, replacing what a run left. */
async function seedWaitingListSeatsRegistrations(db: NodePgDatabase, conferenceId: string) {
	// the specs seat people, so start from scratch; the members go with their delegations
	await db.delete(schema.delegation).where(eq(schema.delegation.conferenceId, conferenceId));
	await db
		.delete(schema.singleParticipant)
		.where(
			inArray(
				schema.singleParticipant.conferenceParticipantId,
				db
					.select({ id: schema.conferenceParticipant.id })
					.from(schema.conferenceParticipant)
					.where(eq(schema.conferenceParticipant.conferenceId, conferenceId))
			)
		);
	await db
		.delete(schema.waitingListEntry)
		.where(eq(schema.waitingListEntry.conferenceId, conferenceId));

	const { rejectedSingle, rejectedDelegate, roleHolder } = E2E_WAITING_SEATS_PEOPLE;
	await db.insert(schema.singleParticipant).values(
		makeSeedSingleParticipant({
			conferenceParticipantId: await upsertParticipant(db, conferenceId, rejectedSingle.id),
			applied: true
		})
	);
	await db.insert(schema.singleParticipant).values(
		makeSeedSingleParticipant({
			conferenceParticipantId: await upsertParticipant(db, conferenceId, roleHolder.id),
			applied: true,
			assignedRoleId: E2E_WAITING_SEATS_PRESS_ROLE_ID
		})
	);

	await db
		.insert(schema.delegation)
		.values({ ...makeSeedDelegation({ conferenceId, applied: true }), id: DELEGATION_ID });
	await db.insert(schema.delegationMember).values(
		makeSeedDelegationMember({
			delegationId: DELEGATION_ID,
			conferenceParticipantId: await upsertParticipant(db, conferenceId, rejectedDelegate.id),
			isHeadDelegate: true
		})
	);

	for (const { id: userId } of [rejectedSingle, rejectedDelegate]) {
		await db.insert(schema.waitingListEntry).values({
			conferenceId,
			userId,
			schoolId: SCHOOL_ID,
			motivation: 'Ich möchte doch noch dabei sein.',
			experience: 'Etwas Erfahrung.'
		});
	}
}
