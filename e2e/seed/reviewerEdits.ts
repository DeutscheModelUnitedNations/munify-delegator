/**
 * Fixtures for reviewing one paper after another and for a reviewer's edit of a paper
 * (e2e/papers/reviewer-edit.spec.ts).
 *
 * A conference in preparation with one committee and two agenda items. Three delegates seated in
 * it each wrote a submitted position paper: two on the first agenda item (the reviewer reviews
 * the first and jumps to the second), one on the second (the reviewer edits it, its author reads
 * the history).
 *
 * Every run puts the papers back as they are here: submitted, one version, no reviews.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, inArray } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedDelegationMember } from '../../src/api/db/seed-data/delegationMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertCommittee, upsertConference, upsertSeatedDelegations } from './conference';
import { seatNations } from './conferenceRole';
import { upsertParticipant } from './participant';
import { upsertSubmittedPaper } from './paper';
import { upsertTeamMember } from './teamMember';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const E2E_REVIEWER_EDITS = {
	conference: 'e2e00000conference0000024',
	committee: 'e2e00000editscommittee001',
	agendaItems: {
		queue: 'e2e00000editsagendaitem01',
		edit: 'e2e00000editsagendaitem02'
	},
	papers: {
		first: 'e2e00000editspaper0000001',
		next: 'e2e00000editspaper0000002',
		edited: 'e2e00000editspaper0000003'
	},
	reviewer: { id: 'e2e-edits-reviewer', givenName: 'Rita', familyName: 'Redigiert' },
	delegates: {
		first: 'e2e-edits-delegate-first',
		next: 'e2e-edits-delegate-next',
		edited: 'e2e-edits-delegate-edited'
	}
} as const;

/** The text each paper starts with. */
export const E2E_REVIEWER_EDITS_TEXT = {
	first: 'Die Delegation fordert mehr Schulen.',
	next: 'Die Delegation fordert sauberes Wasser.',
	edited: 'Die Delegation fordert bessere Straßen.'
} as const;

const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

export async function seedReviewerEdits(db: NodePgDatabase) {
	const e = E2E_REVIEWER_EDITS;
	await upsertUsers(db, [
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: e.reviewer.id,
			givenName: e.reviewer.givenName,
			familyName: e.reviewer.familyName
		},
		...Object.values(e.delegates).map((id) => ({ ...makeSeedUser(), ...COMPLETE_PROFILE, id }))
	]);

	await upsertConference(db, {
		id: e.conference,
		title: 'E2E Reviewer Edits',
		state: 'PREPARATION',
		nations: { DEU: 'DE', FRA: 'FR', ITA: 'IT' }
	});
	await db
		.update(schema.conference)
		.set({
			isOpenPaperSubmission: true,
			assignmentReleased: true,
			assignmentReleasedAt: new Date()
		})
		.where(eq(schema.conference.id, e.conference));

	const committee = await upsertCommittee(
		db,
		e.conference,
		{ id: e.committee, name: 'E2E Edits Committee', abbreviation: 'EEC' },
		0
	);
	for (const [id, title] of [
		[e.agendaItems.queue, 'E2E Review Queue'],
		[e.agendaItems.edit, 'E2E Reviewer Edit']
	] as const) {
		const row = { id, title, committeeId: committee.id };
		await db
			.insert(schema.committeeAgendaItem)
			.values(row)
			.onConflictDoUpdate({ target: schema.committeeAgendaItem.id, set: row });
	}
	await seatNations(db, committee, ['DEU', 'FRA', 'ITA']);

	const papers = [
		['first', 'DEU', e.agendaItems.queue],
		['next', 'FRA', e.agendaItems.queue],
		['edited', 'ITA', e.agendaItems.edit]
	] as const;
	await upsertSeatedDelegations(db, {
		conferenceId: e.conference,
		delegations: papers.map(([key, nation]) => [`e2e00000editsdelegation${key}`, nation] as const)
	});

	await upsertTeamMember(db, e.conference, e.reviewer.id, 'REVIEWER');

	// a run starts without the versions (and so the reviews) of the last one
	await db
		.delete(schema.paperVersion)
		.where(inArray(schema.paperVersion.paperId, Object.values(e.papers)));
	for (const [key, , agendaItemId] of papers) {
		const delegationId = `e2e00000editsdelegation${key}`;
		const authorParticipantId = await upsertParticipant(db, e.conference, e.delegates[key]);
		const member = {
			...makeSeedDelegationMember({
				delegationId,
				conferenceParticipantId: authorParticipantId,
				isHeadDelegate: true
			}),
			id: `e2e00000editsmember${key}`,
			assignedCommitteeId: committee.id
		};
		await db
			.insert(schema.delegationMember)
			.values(member)
			.onConflictDoUpdate({ target: schema.delegationMember.id, set: member });
		await upsertSubmittedPaper(db, {
			id: e.papers[key],
			authorParticipantId,
			delegationId,
			agendaItemId,
			content: { type: 'doc', content: [paragraph(E2E_REVIEWER_EDITS_TEXT[key])] }
		});
	}
}
