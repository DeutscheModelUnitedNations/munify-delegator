import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, inArray } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedDelegation } from '../../src/api/db/seed-data/delegation';
import { makeSeedDelegationMember } from '../../src/api/db/seed-data/delegationMember';
import { makeSeedTeamMember } from '../../src/api/db/seed-data/teamMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertAgendaItems, upsertCommittee, upsertConference } from './conference';
import { seatNations, upsertNationRole } from './conferenceRole';
import { upsertParticipant } from './participant';
import { COMPLETE_PROFILE, upsertUsers } from './user';

/**
 * A spec's own conference in preparation where delegates write papers: assignment released, paper
 * submission open.
 */
export async function upsertPaperConference(
	db: NodePgDatabase,
	options: { id: string; title: string; nations: Record<string, string> }
) {
	await upsertConference(db, { ...options, state: 'PREPARATION' });
	await db
		.update(schema.conference)
		.set({
			isOpenPaperSubmission: true,
			assignmentReleased: true,
			assignmentReleasedAt: new Date()
		})
		.where(eq(schema.conference.id, options.id));
}

/**
 * A submitted position paper with one version (`<paperId>v1`), as a run should find it: the row
 * is upserted, the version inserted (delete the paper's versions first).
 */
export async function upsertSubmittedPaper(
	db: NodePgDatabase,
	{
		id,
		authorParticipantId,
		delegationId,
		agendaItemId,
		content
	}: {
		id: string;
		authorParticipantId: string;
		delegationId: string;
		agendaItemId: string;
		content: unknown;
	}
) {
	const paper = {
		id,
		authorParticipantId,
		delegationId,
		agendaItemId,
		status: 'SUBMITTED' as const,
		type: 'POSITION_PAPER' as const,
		firstSubmittedAt: new Date()
	};
	await db
		.insert(schema.paper)
		.values(paper)
		.onConflictDoUpdate({ target: schema.paper.id, set: paper });
	await db
		.insert(schema.paperVersion)
		.values({ id: `${id}v1`, version: 1, content, paperId: id, status: 'SUBMITTED' });
}

/**
 * Puts the papers back to one submitted version each (`upsertSubmittedPaper`); their reviews go
 * with the versions.
 */
export async function resetSubmittedPapers(
	db: NodePgDatabase,
	{
		paperIds,
		content,
		...paper
	}: {
		paperIds: readonly string[];
		authorParticipantId: string;
		delegationId: string;
		agendaItemId: string;
		content: (paperId: string) => unknown;
	}
) {
	await db.delete(schema.paperVersion).where(inArray(schema.paperVersion.paperId, [...paperIds]));
	for (const id of paperIds) {
		await upsertSubmittedPaper(db, { ...paper, id, content: content(id) });
	}
}

function oneParagraph() {
	return {
		type: 'doc',
		content: [
			{ type: 'paragraph', content: [{ type: 'text', text: 'Die Delegation fordert Handeln.' }] }
		]
	};
}

/**
 * The people and papers of a reviewing spec in its conference (create the conference first): the
 * users, Germany's delegation with the author as head delegate, one committee with Germany's seat
 * and an agenda item, the papers back to one submitted version each (`resetSubmittedPapers`, no
 * reviews) and the team members.
 */
export async function seedReviewedPaperScene(
	db: NodePgDatabase,
	{
		conferenceId,
		userIds,
		author,
		delegation: { id: delegationId, entryCode, memberId },
		committee: committeeRow,
		agendaItem,
		paperIds,
		team
	}: {
		conferenceId: string;
		userIds: readonly string[];
		author: string;
		delegation: { id: string; entryCode: string; memberId: string };
		committee: { id: string; name: string; abbreviation: string };
		agendaItem: { id: string; title: string };
		paperIds: readonly string[];
		team: readonly (readonly [
			userId: string,
			role: NonNullable<typeof schema.teamMember.$inferInsert.role>
		])[];
	}
) {
	await upsertUsers(
		db,
		userIds.map((id) => ({ ...makeSeedUser(), ...COMPLETE_PROFILE, id }))
	);
	const delegation = {
		...makeSeedDelegation({ conferenceId, applied: true }),
		id: delegationId,
		entryCode
	};
	await db
		.insert(schema.delegation)
		.values(delegation)
		.onConflictDoUpdate({ target: schema.delegation.id, set: delegation });
	const authorParticipantId = await upsertParticipant(db, conferenceId, author);
	const member = {
		...makeSeedDelegationMember({
			delegationId,
			conferenceParticipantId: authorParticipantId,
			isHeadDelegate: true
		}),
		id: memberId
	};
	await db
		.insert(schema.delegationMember)
		.values(member)
		.onConflictDoUpdate({ target: schema.delegationMember.id, set: member });

	// the paper views draw the delegation's flag, so it holds Germany's seat
	const committee = await upsertCommittee(db, conferenceId, committeeRow, 0);
	await upsertAgendaItems(db, {
		committeeId: committee.id,
		items: [[agendaItem.id, agendaItem.title]]
	});
	await seatNations(db, committee, ['DEU']);
	await db
		.update(schema.delegation)
		.set({ assignedRoleId: await upsertNationRole(db, conferenceId, 'DEU') })
		.where(eq(schema.delegation.id, delegationId));

	await resetSubmittedPapers(db, {
		paperIds,
		authorParticipantId,
		delegationId,
		agendaItemId: agendaItem.id,
		content: oneParagraph
	});

	for (const [userId, role] of team) {
		const row = { ...makeSeedTeamMember({ conferenceId, userId, role }), id: `e2e-team-${userId}` };
		await db
			.insert(schema.teamMember)
			.values(row)
			.onConflictDoUpdate({ target: schema.teamMember.id, set: row });
	}
}
