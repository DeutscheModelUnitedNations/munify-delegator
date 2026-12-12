import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, inArray } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { upsertConference } from './conference';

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
