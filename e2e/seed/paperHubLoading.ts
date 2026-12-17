/**
 * Fixture for the loading states of the paper hub's team tabs (e2e/papers/paper-hub-loading.spec.ts).
 *
 * A conference of its own in PREPARATION, one committee (EPL) with an agenda item and Germany's
 * delegation with one position paper the reviewer accepted. The review matters: without one, the
 * client's cache already holds everything the review timeline asks for (empty review lists) and
 * the timeline never waits for its request.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { seedReviewedPaperScene, upsertPaperConference } from './paper';

export const paperHubLoadingFixture = {
	conferenceId: 'e2e00000conference0000phl',
	people: { author: 'e2e-phl-author', reviewer: 'e2e-phl-reviewer' },
	paperId: 'e2e00000phlpaper000000001',
	reviewId: 'e2e00000phlreview00000001'
} as const;

export async function seedPaperHubLoading(db: NodePgDatabase) {
	const fixture = paperHubLoadingFixture;
	const { people } = fixture;
	await upsertPaperConference(db, {
		id: fixture.conferenceId,
		title: 'E2E Paper Hub Loading Conference',
		nations: { DEU: 'DE' }
	});
	// puts the paper back as submitted, with one version and no review
	await seedReviewedPaperScene(db, {
		conferenceId: fixture.conferenceId,
		userIds: Object.values(people),
		author: people.author,
		delegation: {
			id: 'e2e00000phldelegation0001',
			entryCode: 'LOADINGPHL',
			memberId: 'e2e00000phlmember00000001'
		},
		committee: {
			id: 'e2e00000phlcommittee00001',
			name: 'E2E Paper Hub Loading Committee',
			abbreviation: 'EPL'
		},
		agendaItem: { id: 'e2e00000phlagendaitem0001', title: 'E2E Paper Hub Loading Agenda Item' },
		paperIds: [fixture.paperId],
		team: [[people.reviewer, 'REVIEWER']]
	});
	await db.insert(schema.paperReview).values({
		id: fixture.reviewId,
		paperVersionId: `${fixture.paperId}v1`,
		reviewerId: people.reviewer,
		statusBefore: 'SUBMITTED',
		statusAfter: 'ACCEPTED',
		comments: {
			type: 'doc',
			content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Gut begründet.' }] }]
		}
	});
	await db
		.update(schema.paper)
		.set({ status: 'ACCEPTED' })
		.where(eq(schema.paper.id, fixture.paperId));
}
