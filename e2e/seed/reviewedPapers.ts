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
import { upsertConference } from './conference';
import { seedReviewedPaperScene } from './paper';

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

export async function seedReviewedPapers(db: NodePgDatabase) {
	const fixture = reviewedPapersFixture;
	const { people } = fixture;
	const conferenceId = fixture.conferenceId;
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

	await seedReviewedPaperScene(db, {
		conferenceId,
		userIds: Object.values(people),
		author: people.author,
		delegation: {
			id: fixture.delegationId,
			entryCode: 'REVIEWEDRVP',
			memberId: 'e2e00000rvpmember00000001'
		},
		committee: {
			id: fixture.committeeId,
			name: 'E2E Reviewed Papers Committee',
			abbreviation: 'ERP'
		},
		agendaItem: { id: fixture.agendaItemId, title: 'E2E Reviewed Papers Agenda Item' },
		paperIds: Object.values(fixture.papers),
		team: [
			[people.apiReviewer, 'REVIEWER'],
			[people.uiReviewer, 'REVIEWER'],
			[people.member, 'MEMBER']
		]
	});
	// no hint shown yet, the defaults again
	await db
		.delete(schema.reviewedPaperSetting)
		.where(inArray(schema.reviewedPaperSetting.userId, Object.values(people)));
}
