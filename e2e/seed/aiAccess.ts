/**
 * Fixtures for the personal AI access page (e2e/team/ai-access.spec.ts).
 *
 * A conference of its own that switched AI assistants on, with
 * - Kira Inhalt (content lead), whose assistant may work there but who may not switch it,
 * - Karl Leitung (project management), who may switch it,
 * - Kai Außen, on no team,
 * and one logged assistant call by each team member. Every run starts with exactly these calls and
 * the switch on.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { resetTeam } from './teamMember';
import { COMPLETE_PROFILE, upsertUsers } from './user';
import { upsertConference } from './conference';

const user = (name: string) => `e2e-ai-${name}`;

export const aiAccessFixture = {
	conferenceId: 'e2e00000conference00000ai',
	title: 'E2E AI Access Conference',
	team: {
		content: { id: user('content'), given: 'Kira', family: 'Inhalt', role: 'CONTENT_LEAD' },
		management: { id: user('pm'), given: 'Karl', family: 'Leitung', role: 'PROJECT_MANAGEMENT' }
	},
	outsider: { id: user('outsider'), given: 'Kai', family: 'Außen' },
	/** The tool each team member's assistant called, which only they see on their page. */
	tools: { content: 'e2e_content_tool', management: 'e2e_management_tool' },
	claims: (userId: string) => {
		const person = [...Object.values(aiAccessFixture.team), aiAccessFixture.outsider].find(
			(candidate) => candidate.id === userId
		);
		return person ? { given_name: person.given, family_name: person.family } : {};
	}
} as const;

export async function seedAiAccess(db: NodePgDatabase) {
	const fixture = aiAccessFixture;
	const { id: conferenceId } = await upsertConference(db, {
		id: fixture.conferenceId,
		title: fixture.title,
		state: 'PREPARATION',
		nations: {}
	});
	await db
		.update(schema.conference)
		.set({ mcpEnabled: true })
		.where(eq(schema.conference.id, conferenceId));

	await upsertUsers(
		db,
		[...Object.values(fixture.team), fixture.outsider].map((person) => ({
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: person.id,
			givenName: person.given,
			familyName: person.family
		}))
	);
	await resetTeam(db, { conferenceId, team: Object.values(fixture.team) });

	await db.delete(schema.mcpAuditEntry).where(eq(schema.mcpAuditEntry.conferenceId, conferenceId));
	await db.insert(schema.mcpAuditEntry).values(
		(['content', 'management'] as const).map((who) => ({
			conferenceId,
			userId: fixture.team[who].id,
			clientId: 'e2e-client',
			tool: fixture.tools[who],
			arguments: {},
			outcome: 'OK' as const,
			durationMs: 1
		}))
	);
}
