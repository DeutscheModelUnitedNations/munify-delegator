/**
 * Fixtures for e2e/authorization/reviewer-snippets.spec.ts: a reviewer on the team of the review
 * drafts conference (AI assistants on) and of the one where they stay off, with a closing their
 * assistant may read and a snippet it may not; a second reviewer with a readable snippet of their
 * own; a third reviewer without any (e2e/live/reviewer-snippets.spec.ts). Every run puts the
 * snippets back as they are here.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { inArray } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedTeamMember } from '../../src/api/db/seed-data/teamMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { snippetDocument, snippetLinesDocument } from '../../src/api/db/seed-data/content';
import { E2E_DRAFTS_CONFERENCE_ID, E2E_DRAFTS_OFF_CONFERENCE_ID } from './reviewDrafts';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const E2E_SNIPPETS_CONFERENCE_ID = E2E_DRAFTS_CONFERENCE_ID;
export const E2E_SNIPPETS_OFF_CONFERENCE_ID = E2E_DRAFTS_OFF_CONFERENCE_ID;

export const E2E_SNIPPETS_PEOPLE = {
	reviewer: 'e2e-snippets-reviewer',
	otherReviewer: 'e2e-snippets-reviewer-2',
	/** Starts without snippets; e2e/live/reviewer-snippets.spec.ts adds and deletes them. */
	liveReviewer: 'e2e-snippets-reviewer-live'
} as const;

export const E2E_SNIPPET_IDS = {
	closing: 'e2e00000snippet0000000001',
	hidden: 'e2e00000snippet0000000002',
	others: 'e2e00000snippet0000000003'
} as const;

/** The names of the reviewer's snippets; the hidden one must never reach an assistant. */
export const E2E_SNIPPET_NAMES = {
	closing: 'Signatur',
	hidden: 'E2E Nur für mich',
	others: 'E2E Fremder Baustein'
} as const;

export async function seedReviewerSnippets(db: NodePgDatabase) {
	const people = E2E_SNIPPETS_PEOPLE;
	await upsertUsers(
		db,
		Object.values(people).map((id) => ({ ...makeSeedUser(), ...COMPLETE_PROFILE, id }))
	);
	for (const [conferenceId, userId] of [
		[E2E_SNIPPETS_CONFERENCE_ID, people.reviewer],
		[E2E_SNIPPETS_CONFERENCE_ID, people.otherReviewer],
		[E2E_SNIPPETS_CONFERENCE_ID, people.liveReviewer],
		[E2E_SNIPPETS_OFF_CONFERENCE_ID, people.reviewer]
	] as const) {
		const row = {
			...makeSeedTeamMember({ conferenceId, userId, role: 'REVIEWER' }),
			id: `e2e-team-${conferenceId.slice(-2)}-${userId}`
		};
		await db
			.insert(schema.teamMember)
			.values(row)
			.onConflictDoUpdate({ target: schema.teamMember.id, set: row });
	}

	// whatever a run created or changed goes; the three below come back as they were
	await db
		.delete(schema.reviewerSnippet)
		.where(inArray(schema.reviewerSnippet.userId, Object.values(people)));
	await db.insert(schema.reviewerSnippet).values([
		{
			id: E2E_SNIPPET_IDS.closing,
			userId: people.reviewer,
			name: E2E_SNIPPET_NAMES.closing,
			content: snippetLinesDocument('Mit freundlichen Grüßen,', 'Vorsitz {{Gremium}}'),
			aiReadable: true
		},
		{
			id: E2E_SNIPPET_IDS.hidden,
			userId: people.reviewer,
			name: E2E_SNIPPET_NAMES.hidden,
			content: snippetDocument('Diesen Text liest kein Assistent.'),
			aiReadable: false
		},
		{
			id: E2E_SNIPPET_IDS.others,
			userId: people.otherReviewer,
			name: E2E_SNIPPET_NAMES.others,
			content: snippetDocument('Ein Baustein von jemand anderem.'),
			aiReadable: true
		}
	]);
}
