/**
 * Fixtures for "Papers you reviewed" in the paper hub (e2e/papers/reviewed-by-me.spec.ts).
 *
 * A conference of its own in PREPARATION, one committee (ERB) with an agenda item and Germany's
 * delegation with three submitted position papers, each with one version (`<paperId>v1`). The
 * spec writes their reviews and revisions itself (`reviewedByMeHistory`), so every run starts from
 * the same history. The team:
 * - the reviewer, whose section the spec looks at
 * - another reviewer, who reviews papers too
 * - a third reviewer, who never reviewed a paper and sees no section
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedDelegation } from '../../src/api/db/seed-data/delegation';
import { makeSeedDelegationMember } from '../../src/api/db/seed-data/delegationMember';
import { makeSeedTeamMember } from '../../src/api/db/seed-data/teamMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertAgendaItems, upsertCommittee } from './conference';
import { seatNations, upsertNationRole } from './conferenceRole';
import { upsertParticipant } from './participant';
import { resetSubmittedPapers, upsertPaperConference } from './paper';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const reviewedByMeFixture = {
	conferenceId: 'e2e00000conference0000rbm',
	title: 'E2E Reviewed By Me Conference',
	committeeId: 'e2e00000rbmcommittee00001',
	agendaItemId: 'e2e00000rbmagendaitem0001',
	agendaItemTitle: 'E2E Reviewed By Me Agenda Item',
	delegationId: 'e2e00000rbmdelegation0001',
	people: {
		author: 'e2e-rbm-author',
		reviewer: 'e2e-rbm-reviewer',
		otherReviewer: 'e2e-rbm-other-reviewer',
		newReviewer: 'e2e-rbm-new-reviewer'
	},
	papers: {
		/** Reviewed by the reviewer, then revised: waits for a follow-up review. */
		revised: 'e2e00000rbmpaper000000001',
		/** Reviewed by the reviewer, revised, then reviewed by the other reviewer. */
		reviewedAgain: 'e2e00000rbmpaper000000002',
		/** Reviewed by the other reviewer only. */
		othersOnly: 'e2e00000rbmpaper000000003'
	}
} as const;

function paperContent() {
	return {
		type: 'doc',
		content: [
			{ type: 'paragraph', content: [{ type: 'text', text: 'Die Delegation fordert Handeln.' }] }
		]
	};
}

export async function seedReviewedByMe(db: NodePgDatabase) {
	const fixture = reviewedByMeFixture;
	const { people } = fixture;
	const conferenceId = fixture.conferenceId;
	await upsertUsers(
		db,
		Object.values(people).map((id) => ({ ...makeSeedUser(), ...COMPLETE_PROFILE, id }))
	);
	await upsertPaperConference(db, {
		id: conferenceId,
		title: fixture.title,
		nations: { DEU: 'DE' }
	});

	const delegation = {
		...makeSeedDelegation({ conferenceId, applied: true }),
		id: fixture.delegationId,
		entryCode: 'REVIEWEDRBM'
	};
	await db
		.insert(schema.delegation)
		.values(delegation)
		.onConflictDoUpdate({ target: schema.delegation.id, set: delegation });
	const authorParticipantId = await upsertParticipant(db, conferenceId, people.author);
	const member = {
		...makeSeedDelegationMember({
			delegationId: delegation.id,
			conferenceParticipantId: authorParticipantId,
			isHeadDelegate: true
		}),
		id: 'e2e00000rbmmember00000001'
	};
	await db
		.insert(schema.delegationMember)
		.values(member)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: member });

	const committee = await upsertCommittee(
		db,
		conferenceId,
		{ id: fixture.committeeId, name: 'E2E Reviewed By Me Committee', abbreviation: 'ERB' },
		0
	);
	await upsertAgendaItems(db, {
		committeeId: committee.id,
		items: [[fixture.agendaItemId, fixture.agendaItemTitle]]
	});
	await seatNations(db, committee, ['DEU']);
	await db
		.update(schema.delegation)
		.set({ assignedRoleId: await upsertNationRole(db, conferenceId, 'DEU') })
		.where(eq(schema.delegation.id, delegation.id));

	await resetSubmittedPapers(db, {
		paperIds: Object.values(fixture.papers),
		authorParticipantId,
		delegationId: delegation.id,
		agendaItemId: fixture.agendaItemId,
		content: paperContent
	});

	for (const userId of [people.reviewer, people.otherReviewer, people.newReviewer]) {
		const row = {
			...makeSeedTeamMember({ conferenceId, userId, role: 'REVIEWER' }),
			id: `e2e-team-${userId}`
		};
		await db
			.insert(schema.teamMember)
			.values(row)
			.onConflictDoUpdate({ target: schema.teamMember.id, set: row });
	}
}
