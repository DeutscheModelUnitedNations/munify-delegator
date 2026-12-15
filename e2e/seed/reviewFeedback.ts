/**
 * Fixtures for the review helpfulness survey (e2e/papers/review-feedback.spec.ts).
 *
 * A conference of its own in PREPARATION, one committee (ERF) with an agenda item and Germany's
 * delegation with two position papers, each accepted by the reviewer: the spec rates the first and
 * switches the survey off before the second. Project management reads the statistics. Every run
 * puts the papers back to one version with that one review, no ratings and the survey on.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { seedReviewedPaperScene, upsertPaperConference } from './paper';

export const reviewFeedbackFixture = {
	conferenceId: 'e2e00000conference0000rfb',
	title: 'E2E Review Feedback Conference',
	paperId: 'e2e00000rfbpaper000000001',
	reviewId: 'e2e00000rfbreview00000001',
	/** Reviewed too; the survey is switched off before the author opens it. */
	unratedPaperId: 'e2e00000rfbpaper000000002',
	unratedReviewId: 'e2e00000rfbreview00000002',
	people: {
		author: 'e2e-rfb-author',
		reviewer: 'e2e-rfb-reviewer',
		manager: 'e2e-rfb-manager'
	}
} as const;

export async function seedReviewFeedback(db: NodePgDatabase) {
	const fixture = reviewFeedbackFixture;
	const { people } = fixture;
	await upsertPaperConference(db, {
		id: fixture.conferenceId,
		title: fixture.title,
		nations: { DEU: 'DE' }
	});
	await db
		.update(schema.conference)
		.set({ reviewFeedbackSurvey: true })
		.where(eq(schema.conference.id, fixture.conferenceId));
	await db
		.delete(schema.reviewFeedback)
		.where(eq(schema.reviewFeedback.conferenceId, fixture.conferenceId));

	// drops the paper's versions, their reviews and the reviews' receipts
	await seedReviewedPaperScene(db, {
		conferenceId: fixture.conferenceId,
		userIds: Object.values(people),
		author: people.author,
		delegation: {
			id: 'e2e00000rfbdelegation0001',
			entryCode: 'REVIEWFEEDBACK',
			memberId: 'e2e00000rfbmember00000001'
		},
		committee: {
			id: 'e2e00000rfbcommittee00001',
			name: 'E2E Review Feedback Committee',
			abbreviation: 'ERF'
		},
		agendaItem: { id: 'e2e00000rfbagendaitem0001', title: 'E2E Review Feedback Agenda Item' },
		paperIds: [fixture.paperId, fixture.unratedPaperId],
		team: [
			[people.reviewer, 'REVIEWER'],
			[people.manager, 'PROJECT_MANAGEMENT']
		]
	});

	for (const [paperId, reviewId] of [
		[fixture.paperId, fixture.reviewId],
		[fixture.unratedPaperId, fixture.unratedReviewId]
	]) {
		await db.insert(schema.paperReview).values({
			id: reviewId,
			paperVersionId: `${paperId}v1`,
			reviewerId: people.reviewer,
			statusBefore: 'SUBMITTED',
			statusAfter: 'ACCEPTED',
			comments: {
				type: 'doc',
				content: [
					{ type: 'paragraph', content: [{ type: 'text', text: 'Klar begründet, gut gemacht.' }] }
				]
			}
		});
		await db.update(schema.paper).set({ status: 'ACCEPTED' }).where(eq(schema.paper.id, paperId));
	}
}
