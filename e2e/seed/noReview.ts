/**
 * Fixtures for the "no review" spec (e2e/papers/no-review.spec.ts).
 *
 * A released conference of its own with one committee seating Germany and France:
 * - Germany's delegation is Nora Author; she handed in two position papers on the same agenda
 *   item: the one that counts and its duplicate.
 * - France's delegation is Otto Other, who reads the conference's papers.
 * - Sam Supervisor supervises Nora; Ria Reviewer reviews.
 *
 * Every run puts both papers back to one submitted version without reviews or drafts.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { inArray } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedDelegation } from '../../src/api/db/seed-data/delegation';
import { makeSeedDelegationMember } from '../../src/api/db/seed-data/delegationMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertCommittee } from './conference';
import { seatNations, upsertNationRole } from './conferenceRole';
import { resetSubmittedPapers, upsertPaperConference } from './paper';
import { upsertParticipant } from './participant';
import { upsertTeamMember } from './teamMember';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const E2E_NO_REVIEW_CONFERENCE_ID = 'e2e00000conference0000047';

export const E2E_NO_REVIEW_PEOPLE = {
	author: 'e2e-noreview-author',
	other: 'e2e-noreview-other',
	supervisor: 'e2e-noreview-supervisor',
	reviewer: 'e2e-noreview-reviewer'
} as const;

export const E2E_NO_REVIEW_PAPER_IDS = {
	/** The paper that counts. */
	original: 'e2e00000noreviewpaper00001',
	/** The same paper handed in again: the reviewer returns it as a duplicate. */
	duplicate: 'e2e00000noreviewpaper00002'
} as const;

export const E2E_NO_REVIEW_AGENDA_ITEM_TITLE = 'E2E No Review Topic';

const NATIONS = { DEU: 'DE', FRA: 'FR' };

const contentOf = (text: string) => ({
	type: 'doc',
	content: [{ type: 'paragraph', content: [{ type: 'text', text }] }]
});

export async function seedNoReview(db: NodePgDatabase) {
	const id = E2E_NO_REVIEW_CONFERENCE_ID;
	const people = E2E_NO_REVIEW_PEOPLE;
	await upsertUsers(
		db,
		Object.values(people).map((userId) => ({ ...makeSeedUser(), ...COMPLETE_PROFILE, id: userId }))
	);
	await upsertPaperConference(db, { id, title: 'E2E No Review', nations: NATIONS });

	const committee = await upsertCommittee(
		db,
		id,
		{ id: 'e2e00000noreviewcommittee1', name: 'Generalversammlung', abbreviation: 'GV' },
		0
	);
	await seatNations(db, committee, Object.keys(NATIONS));
	const agendaItem = {
		id: 'e2e00000noreviewagendaitem',
		title: E2E_NO_REVIEW_AGENDA_ITEM_TITLE,
		committeeId: committee.id
	};
	await db
		.insert(schema.committeeAgendaItem)
		.values(agendaItem)
		.onConflictDoUpdate({ target: schema.committeeAgendaItem.id, set: agendaItem });

	/** A delegation of one member holding the nation's role; answers the member's participant row. */
	async function delegationOf({
		delegationId,
		nation,
		userId
	}: {
		delegationId: string;
		nation: keyof typeof NATIONS;
		userId: string;
	}) {
		const delegation = {
			...makeSeedDelegation({ conferenceId: id, applied: true }),
			id: delegationId,
			entryCode: `NOREVIEW${nation}`,
			assignedRoleId: await upsertNationRole(db, id, nation)
		};
		await db
			.insert(schema.delegation)
			.values(delegation)
			.onConflictDoUpdate({ target: schema.delegation.id, set: delegation });
		const conferenceParticipantId = await upsertParticipant(db, id, userId);
		const member = {
			...makeSeedDelegationMember({
				delegationId,
				conferenceParticipantId,
				assignedCommitteeId: committee.id,
				isHeadDelegate: true
			}),
			id: `e2e-noreview-member-${userId}`
		};
		await db
			.insert(schema.delegationMember)
			.values(member)
			.onConflictDoUpdate({ target: schema.delegationMember.id, set: member });
		return conferenceParticipantId;
	}

	const authorDelegationId = 'e2e00000noreviewdelegation1';
	const authorParticipantId = await delegationOf({
		delegationId: authorDelegationId,
		nation: 'DEU',
		userId: people.author
	});
	await delegationOf({
		delegationId: 'e2e00000noreviewdelegation2',
		nation: 'FRA',
		userId: people.other
	});

	const supervisor = {
		id: 'e2e00000noreviewsupervisor',
		conferenceParticipantId: await upsertParticipant(db, id, people.supervisor),
		plansOwnAttendenceAtConference: true,
		connectionCode: 'NOREVIEWSAM'
	};
	await db
		.insert(schema.conferenceSupervisor)
		.values(supervisor)
		.onConflictDoUpdate({ target: schema.conferenceSupervisor.id, set: supervisor });
	await db
		.insert(schema.supervision)
		.values({ a: supervisor.id, b: authorParticipantId })
		.onConflictDoNothing();

	await upsertTeamMember(db, id, people.reviewer, 'REVIEWER');

	const paperIds = Object.values(E2E_NO_REVIEW_PAPER_IDS);
	await db
		.delete(schema.paperReviewDraft)
		.where(inArray(schema.paperReviewDraft.paperId, paperIds));
	await resetSubmittedPapers(db, {
		paperIds,
		authorParticipantId,
		delegationId: authorDelegationId,
		agendaItemId: agendaItem.id,
		content: () => contentOf('Die Position Deutschlands zum Thema.')
	});
}
