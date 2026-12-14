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
import { seedReviewedPaperScene, upsertPaperConference } from './paper';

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

export async function seedReviewedByMe(db: NodePgDatabase) {
	const fixture = reviewedByMeFixture;
	const { people } = fixture;
	await upsertPaperConference(db, {
		id: fixture.conferenceId,
		title: fixture.title,
		nations: { DEU: 'DE' }
	});
	await seedReviewedPaperScene(db, {
		conferenceId: fixture.conferenceId,
		userIds: Object.values(people),
		author: people.author,
		delegation: {
			id: fixture.delegationId,
			entryCode: 'REVIEWEDRBM',
			memberId: 'e2e00000rbmmember00000001'
		},
		committee: {
			id: fixture.committeeId,
			name: 'E2E Reviewed By Me Committee',
			abbreviation: 'ERB'
		},
		agendaItem: { id: fixture.agendaItemId, title: fixture.agendaItemTitle },
		paperIds: Object.values(fixture.papers),
		team: [people.reviewer, people.otherReviewer, people.newReviewer].map(
			(userId) => [userId, 'REVIEWER'] as const
		)
	});
}
