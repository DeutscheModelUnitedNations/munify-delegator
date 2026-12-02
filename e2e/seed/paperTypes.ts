/**
 * Fixtures for the paper types spec (e2e/papers/paper-types.spec.ts).
 *
 * A separate conference, because the spec switches paper types on: its roles are released and it
 * takes papers, a non-state actor delegation holds one delegate, and project management keeps it.
 * Every run resets the switches to the defaults of a new conference (non-state actors write
 * position papers only) and leaves one introduction paper the delegate wrote before, which stays
 * theirs while introduction papers are off.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, eq, ne } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedDelegation } from '../../src/api/db/seed-data/delegation';
import { makeSeedDelegationMember } from '../../src/api/db/seed-data/delegationMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertConference } from './conference';
import { upsertParticipant } from './participant';
import { upsertTeamMember } from './teamMember';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const E2E_PAPER_TYPES_CONFERENCE_ID = 'e2e00000conference0000031';
export const E2E_PAPER_TYPES_PM_ID = 'e2e-paper-types-pm';
export const E2E_PAPER_TYPES_NSA_DELEGATE_ID = 'e2e-paper-types-nsa';
export const E2E_PAPER_TYPES_DELEGATION_ID = 'e2e00000ptdelegation00001';
export const E2E_PAPER_TYPES_INTRODUCTION_PAPER_ID = 'e2e00000paper00000000031';
const NSA_ID = 'e2e00000ptnsarole0000001';
const MEMBER_ID = 'e2e00000ptdelegationmemb1';
const INTRODUCTION_VERSION_ID = 'e2e00000paperversion0031';

export async function seedPaperTypes(db: NodePgDatabase) {
	const { id: conferenceId } = await upsertConference(db, {
		id: E2E_PAPER_TYPES_CONFERENCE_ID,
		title: 'E2E Paper Types Conference',
		state: 'PREPARATION',
		nations: {}
	});
	await db
		.update(schema.conference)
		.set({
			assignmentReleased: true,
			isOpenPaperSubmission: true,
			nsaIntroductionPapers: false,
			nsaPositionPapers: true,
			nsaWorkingPapers: false,
			nationPositionPapers: true,
			nationWorkingPapers: true
		})
		.where(eq(schema.conference.id, conferenceId));

	const nsa = {
		id: NSA_ID,
		conferenceId,
		kind: 'NON_STATE_ACTOR' as const,
		name: 'E2E Paper Types NSA',
		abbreviation: 'E2EPT',
		description: 'Writes papers in the paper types spec',
		icon: 'bird',
		seatAmount: 1
	};
	await db
		.insert(schema.conferenceRole)
		.values(nsa)
		.onConflictDoUpdate({ target: schema.conferenceRole.id, set: nsa });

	await upsertUsers(db, [
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: E2E_PAPER_TYPES_PM_ID,
			givenName: 'E2E',
			familyName: 'PaperTypesPM'
		},
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: E2E_PAPER_TYPES_NSA_DELEGATE_ID,
			givenName: 'E2E',
			familyName: 'PaperTypesNSA'
		}
	]);
	await upsertTeamMember(db, conferenceId, E2E_PAPER_TYPES_PM_ID, 'PROJECT_MANAGEMENT');

	const delegation = {
		...makeSeedDelegation({ conferenceId, applied: true }),
		id: E2E_PAPER_TYPES_DELEGATION_ID,
		assignedRoleId: NSA_ID
	};
	await db
		.insert(schema.delegation)
		.values(delegation)
		.onConflictDoUpdate({ target: schema.delegation.id, set: delegation });
	const authorParticipantId = await upsertParticipant(
		db,
		conferenceId,
		E2E_PAPER_TYPES_NSA_DELEGATE_ID
	);
	const member = {
		...makeSeedDelegationMember({
			delegationId: delegation.id,
			conferenceParticipantId: authorParticipantId,
			isHeadDelegate: true,
			assignedCommitteeId: null
		}),
		id: MEMBER_ID
	};
	await db
		.insert(schema.delegationMember)
		.values(member)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: member });

	// Papers an earlier run wrote through the API; the seeded introduction paper stays
	await db
		.delete(schema.paper)
		.where(
			and(
				eq(schema.paper.delegationId, delegation.id),
				ne(schema.paper.id, E2E_PAPER_TYPES_INTRODUCTION_PAPER_ID)
			)
		);
	const introduction = {
		id: E2E_PAPER_TYPES_INTRODUCTION_PAPER_ID,
		type: 'INTRODUCTION_PAPER' as const,
		status: 'DRAFT' as const,
		authorParticipantId,
		delegationId: delegation.id,
		agendaItemId: null,
		firstSubmittedAt: null
	};
	await db
		.insert(schema.paper)
		.values(introduction)
		.onConflictDoUpdate({ target: schema.paper.id, set: introduction });
	await db
		.delete(schema.paperVersion)
		.where(eq(schema.paperVersion.paperId, E2E_PAPER_TYPES_INTRODUCTION_PAPER_ID));
	await db.insert(schema.paperVersion).values({
		id: INTRODUCTION_VERSION_ID,
		version: 1,
		status: 'DRAFT',
		content: { type: 'doc', content: [{ type: 'paragraph' }] },
		paperId: E2E_PAPER_TYPES_INTRODUCTION_PAPER_ID
	});
}
