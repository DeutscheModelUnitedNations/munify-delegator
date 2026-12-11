/**
 * Fixtures for hearing of changes on reviewed papers (e2e/papers/reviewed-papers.spec.ts).
 *
 * A conference of its own in PREPARATION, paper submission open, one committee with an agenda item
 * and Germany's delegation with four submitted position papers. The team:
 * - Rita Api (Reviewer): reviews through the API, two papers, and changes her setting
 * - Ruth Ui (Reviewer): reviews in the paper hub, two papers, and sees the hint once
 * - Max Mitglied (Member): may not review papers, so the setting does not apply to him
 *
 * Every run puts the papers back to one submitted version without reviews, and the people back to
 * no reviewed paper setting (so no hint shown yet and the defaults).
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, inArray } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedDelegation } from '../../src/api/db/seed-data/delegation';
import { makeSeedDelegationMember } from '../../src/api/db/seed-data/delegationMember';
import { makeSeedTeamMember } from '../../src/api/db/seed-data/teamMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertCommittee, upsertConference } from './conference';
import { seatNations, upsertNationRole } from './conferenceRole';
import { upsertParticipant } from './participant';
import { upsertSubmittedPaper } from './paper';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const reviewedPapersFixture = {
	conferenceId: 'e2e00000conference0000rvp',
	title: 'E2E Reviewed Papers Conference',
	committeeId: 'e2e00000rvpcommittee00001',
	agendaItemId: 'e2e00000rvpagendaitem0001',
	delegationId: 'e2e00000rvpdelegation0001',
	people: {
		author: 'e2e-rvp-author',
		apiReviewer: 'e2e-rvp-api-reviewer',
		uiReviewer: 'e2e-rvp-ui-reviewer',
		member: 'e2e-rvp-member'
	},
	papers: {
		apiFirst: 'e2e00000rvppaper000000001',
		apiSecond: 'e2e00000rvppaper000000002',
		uiFirst: 'e2e00000rvppaper000000003',
		uiSecond: 'e2e00000rvppaper000000004'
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

export async function seedReviewedPapers(db: NodePgDatabase) {
	const fixture = reviewedPapersFixture;
	const { people } = fixture;
	const conferenceId = fixture.conferenceId;
	await upsertUsers(
		db,
		Object.values(people).map((id) => ({ ...makeSeedUser(), ...COMPLETE_PROFILE, id }))
	);
	// the paper views draw the delegation's flag, so it holds Germany's seat
	await upsertConference(db, {
		id: conferenceId,
		title: fixture.title,
		state: 'PREPARATION',
		nations: { DEU: 'DE' }
	});
	await db
		.update(schema.conference)
		.set({ isOpenPaperSubmission: true })
		.where(eq(schema.conference.id, conferenceId));

	const delegation = {
		...makeSeedDelegation({ conferenceId, applied: true }),
		id: fixture.delegationId,
		entryCode: 'REVIEWEDRVP'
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
		id: 'e2e00000rvpmember00000001'
	};
	await db
		.insert(schema.delegationMember)
		.values(member)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: member });

	const committee = await upsertCommittee(
		db,
		conferenceId,
		{ id: fixture.committeeId, name: 'E2E Reviewed Papers Committee', abbreviation: 'ERP' },
		0
	);
	const agendaItem = {
		id: fixture.agendaItemId,
		title: 'E2E Reviewed Papers Agenda Item',
		committeeId: committee.id
	};
	await db
		.insert(schema.committeeAgendaItem)
		.values(agendaItem)
		.onConflictDoUpdate({ target: schema.committeeAgendaItem.id, set: agendaItem });
	await seatNations(db, committee, ['DEU']);
	await db
		.update(schema.delegation)
		.set({ assignedRoleId: await upsertNationRole(db, conferenceId, 'DEU') })
		.where(eq(schema.delegation.id, delegation.id));

	// the papers as a run should find them: submitted, one version, no review (reviews go with it)
	const paperIds = Object.values(fixture.papers);
	await db.delete(schema.paperVersion).where(inArray(schema.paperVersion.paperId, paperIds));
	for (const paperId of paperIds) {
		await upsertSubmittedPaper(db, {
			id: paperId,
			authorParticipantId,
			delegationId: delegation.id,
			agendaItemId: agendaItem.id,
			content: paperContent()
		});
	}

	for (const [userId, role] of [
		[people.apiReviewer, 'REVIEWER'],
		[people.uiReviewer, 'REVIEWER'],
		[people.member, 'MEMBER']
	] as const) {
		const row = { ...makeSeedTeamMember({ conferenceId, userId, role }), id: `e2e-team-${userId}` };
		await db
			.insert(schema.teamMember)
			.values(row)
			.onConflictDoUpdate({ target: schema.teamMember.id, set: row });
	}
	// no hint shown yet, the defaults again
	await db
		.delete(schema.reviewedPaperSetting)
		.where(inArray(schema.reviewedPaperSetting.userId, Object.values(people)));
}
