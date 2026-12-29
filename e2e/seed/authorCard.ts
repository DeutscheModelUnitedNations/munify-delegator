/**
 * Fixture for the user card of somebody the reader knows by name only (e2e/team/user-card.spec.ts).
 *
 * A conference of its own in PREPARATION with Germany's submitted position paper, whose author gave
 * up the registration since: participant care no longer looks after them, and reads just the name of
 * a paper's author.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { seedReviewedPaperScene, upsertPaperConference } from './paper';

export const authorCardFixture = {
	conferenceId: 'e2e00000conference0000atc',
	people: { author: 'e2e-atc-author', care: 'e2e-atc-care' }
} as const;

export async function seedAuthorCard(db: NodePgDatabase) {
	const { conferenceId, people } = authorCardFixture;
	const memberId = 'e2e00000atcmember00000001';
	await upsertPaperConference(db, {
		id: conferenceId,
		title: 'E2E Author Card Conference',
		nations: { DEU: 'DE' }
	});
	await seedReviewedPaperScene(db, {
		conferenceId,
		userIds: Object.values(people),
		author: people.author,
		delegation: { id: 'e2e00000atcdelegation0001', entryCode: 'AUTHORCARD', memberId },
		committee: {
			id: 'e2e00000atccommittee00001',
			name: 'E2E Author Card Committee',
			abbreviation: 'EAC'
		},
		agendaItem: { id: 'e2e00000atcagendaitem0001', title: 'E2E Author Card Agenda Item' },
		paperIds: ['e2e00000atcpaper000000001'],
		team: [[people.care, 'PARTICIPANT_CARE']]
	});
	// the registration ends, the participant row stays while the paper names it
	await db.delete(schema.delegationMember).where(eq(schema.delegationMember.id, memberId));
}
