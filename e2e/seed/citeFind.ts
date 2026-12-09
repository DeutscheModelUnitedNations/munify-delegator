/**
 * Fixture for "Find in paper" in the author's view (e2e/papers/cite-find.spec.ts).
 *
 * A conference in preparation with one committee and agenda item. A delegate seated in it wrote a
 * submitted position paper; a reviewer reviewed it with a comment quoting one of its sentences.
 * The author's view of the paper is editable, the reviewer's read-only.
 *
 * Every run puts the paper back as it is here: one version with that one review.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedDelegationMember } from '../../src/api/db/seed-data/delegationMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertAgendaItems, upsertCommittee, upsertSeatedDelegations } from './conference';
import { seatNations } from './conferenceRole';
import { upsertParticipant } from './participant';
import { upsertPaperConference, upsertSubmittedPaper } from './paper';
import { upsertTeamMember } from './teamMember';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const E2E_CITE_FIND = {
	conference: 'e2e00000conference0000045',
	committee: 'e2e00000citecommittee0001',
	agendaItem: 'e2e00000citeagendaitem001',
	delegation: 'e2e00000citedelegation001',
	member: 'e2e00000citemember0000001',
	paper: 'e2e00000citepaper00000001',
	review: 'e2e00000citereview0000001',
	reviewer: { id: 'e2e-cite-reviewer', givenName: 'Quentin', familyName: 'Zitat' },
	author: 'e2e-cite-author'
} as const;

/** The sentence the review quotes; the paper writes part of it in bold. */
export const E2E_CITE_FIND_QUOTE = 'Die Delegation fordert sauberes Trinkwasser für alle Schulen.';

export async function seedCiteFind(db: NodePgDatabase) {
	const e = E2E_CITE_FIND;
	await upsertUsers(db, [
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: e.reviewer.id,
			givenName: e.reviewer.givenName,
			familyName: e.reviewer.familyName
		},
		{ ...makeSeedUser(), ...COMPLETE_PROFILE, id: e.author }
	]);

	await upsertPaperConference(db, {
		id: e.conference,
		title: 'E2E Find in Paper',
		nations: { DEU: 'DE' }
	});

	const committee = await upsertCommittee(
		db,
		e.conference,
		{ id: e.committee, name: 'E2E Cite Committee', abbreviation: 'ECC' },
		0
	);
	await upsertAgendaItems(db, {
		committeeId: committee.id,
		items: [[e.agendaItem, 'E2E Find in Paper']]
	});
	await seatNations(db, committee, ['DEU']);
	await upsertSeatedDelegations(db, {
		conferenceId: e.conference,
		delegations: [[e.delegation, 'DEU']]
	});
	await upsertTeamMember(db, e.conference, e.reviewer.id, 'REVIEWER');

	const authorParticipantId = await upsertParticipant(db, e.conference, e.author);
	const member = {
		...makeSeedDelegationMember({
			delegationId: e.delegation,
			conferenceParticipantId: authorParticipantId,
			isHeadDelegate: true
		}),
		id: e.member,
		assignedCommitteeId: committee.id
	};
	await db
		.insert(schema.delegationMember)
		.values(member)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: member });

	// a run starts without the versions and reviews of the last one
	await db.delete(schema.paperReview).where(eq(schema.paperReview.id, e.review));
	await db.delete(schema.paperVersion).where(eq(schema.paperVersion.paperId, e.paper));
	await upsertSubmittedPaper(db, {
		id: e.paper,
		authorParticipantId,
		delegationId: e.delegation,
		agendaItemId: e.agendaItem,
		content: {
			type: 'doc',
			content: [
				{ type: 'paragraph', content: [{ type: 'text', text: 'Einleitung zum Thema.' }] },
				{
					type: 'paragraph',
					content: [
						{ type: 'text', text: 'Die Delegation fordert ' },
						{ type: 'text', text: 'sauberes Trinkwasser', marks: [{ type: 'bold' }] },
						{ type: 'text', text: ' für alle Schulen.' }
					]
				}
			]
		}
	});
	await db.insert(schema.paperReview).values({
		id: e.review,
		paperVersionId: `${e.paper}v1`,
		reviewerId: e.reviewer.id,
		comments: {
			type: 'doc',
			content: [
				{
					type: 'blockquote',
					content: [{ type: 'paragraph', content: [{ type: 'text', text: E2E_CITE_FIND_QUOTE }] }]
				},
				{ type: 'paragraph', content: [{ type: 'text', text: 'Bitte belegt das mit Quellen.' }] }
			]
		}
	});
}
