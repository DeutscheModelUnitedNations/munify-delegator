/**
 * Fixtures for merging schools on the schools page (e2e/team/school-merge.spec.ts).
 *
 * A conference of its own with a participant care member and four people, each naming a school:
 * two applied single participants whose schools are spelled almost alike, which DELEGATOR suggests
 * merging (suggestions only look at people of applied registrations), and two people waiting with
 * different schools the spec merges by hand. Merging deletes schools and moves people to the school
 * kept, so every run puts the schools, entries and each person's school back.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../src/api/db/schema';
import { upsertConference } from './conference';
import { upsertTeamMember } from './teamMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { COMPLETE_PROFILE, upsertUsers } from './user';
import { upsertParticipant } from './participant';
import { makeSeedSingleParticipant } from '../../src/api/db/seed-data/singleParticipant';
import { eq } from 'drizzle-orm';

export const E2E_SCHOOL_MERGE_CONFERENCE_ID = 'e2e00000conference0000046';
export const E2E_SCHOOL_MERGE_CARE_ID = 'e2e-school-merge-care';

export const SUGGESTED_SCHOOLS = [
	{ id: 'e2e00000school0000000004', name: 'E2E Humboldt Gymnasium Musterstadt' },
	{ id: 'e2e00000school0000000005', name: 'E2E Humbolt Gymnasium Musterstadt' }
] as const;
export const HAND_MERGED_SCHOOLS = [
	{ id: 'e2e00000school0000000006', name: 'E2E Lessing Kombischule' },
	{ id: 'e2e00000school0000000007', name: 'E2E Goethe Kombischule' }
] as const;

export async function seedSchoolMerge(db: NodePgDatabase) {
	await upsertConference(db, {
		id: E2E_SCHOOL_MERGE_CONFERENCE_ID,
		title: 'E2E School Merge Conference',
		state: 'PARTICIPANT_REGISTRATION',
		nations: {}
	});

	const schools = [...SUGGESTED_SCHOOLS, ...HAND_MERGED_SCHOOLS];
	const people = schools.map((school, index) => ({
		userId: `e2e-school-merge-${index}`,
		schoolId: school.id
	}));
	const applicants = people.slice(0, SUGGESTED_SCHOOLS.length);
	const waiting = people.slice(SUGGESTED_SCHOOLS.length);
	await upsertUsers(db, [
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: E2E_SCHOOL_MERGE_CARE_ID,
			givenName: 'Merge',
			familyName: 'Care'
		},
		...people.map(({ userId }, index) => ({
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: userId,
			givenName: 'Merge',
			familyName: `Waiting ${index}`
		}))
	]);
	await upsertTeamMember(
		db,
		E2E_SCHOOL_MERGE_CONFERENCE_ID,
		E2E_SCHOOL_MERGE_CARE_ID,
		'PARTICIPANT_CARE'
	);

	for (const school of schools) {
		await db
			.insert(schema.school)
			.values(school)
			.onConflictDoUpdate({ target: schema.school.id, set: { name: school.name } });
	}

	for (const [index, applicant] of applicants.entries()) {
		const participantId = await upsertParticipant(
			db,
			E2E_SCHOOL_MERGE_CONFERENCE_ID,
			applicant.userId
		);
		await db
			.update(schema.conferenceParticipant)
			.set({ schoolId: applicant.schoolId })
			.where(eq(schema.conferenceParticipant.id, participantId));
		const single = {
			...makeSeedSingleParticipant({ conferenceParticipantId: participantId, applied: true }),
			id: `e2e00000schoolmergesp00${index}`
		};
		await db
			.insert(schema.singleParticipant)
			.values(single)
			.onConflictDoUpdate({ target: schema.singleParticipant.id, set: { applied: true } });
	}

	for (const entry of waiting) {
		const row = {
			...entry,
			conferenceId: E2E_SCHOOL_MERGE_CONFERENCE_ID,
			experience: 'e',
			motivation: 'm',
			assignedAt: null
		};
		await db
			.insert(schema.waitingListEntry)
			.values(row)
			.onConflictDoUpdate({
				target: [schema.waitingListEntry.conferenceId, schema.waitingListEntry.userId],
				set: row
			});
	}
}
