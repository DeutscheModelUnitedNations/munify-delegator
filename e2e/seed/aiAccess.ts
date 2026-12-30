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

type Person = { id: string; given: string; family: string };

/**
 * A conference of its own with assistants switched on, its people and team as given, and no
 * logged calls yet.
 */
async function assistantConference(
	db: NodePgDatabase,
	{
		id,
		title,
		people,
		team
	}: {
		id: string;
		title: string;
		people: readonly Person[];
		team: Parameters<typeof resetTeam>[1]['team'];
	}
) {
	const { id: conferenceId } = await upsertConference(db, {
		id,
		title,
		state: 'PREPARATION',
		nations: {}
	});
	await db
		.update(schema.conference)
		.set({ mcpEnabled: true })
		.where(eq(schema.conference.id, conferenceId));
	await upsertUsers(
		db,
		people.map((person) => ({
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: person.id,
			givenName: person.given,
			familyName: person.family
		}))
	);
	await resetTeam(db, { conferenceId, team });
	await db.delete(schema.mcpAuditEntry).where(eq(schema.mcpAuditEntry.conferenceId, conferenceId));
	return conferenceId;
}

export async function seedAiAccess(db: NodePgDatabase) {
	const fixture = aiAccessFixture;
	const conferenceId = await assistantConference(db, {
		id: fixture.conferenceId,
		title: fixture.title,
		people: [...Object.values(fixture.team), fixture.outsider],
		team: Object.values(fixture.team)
	});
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

	await seedAiLog(db);
}

/**
 * Fixtures for the team's AI log (e2e/team/ai-log.spec.ts): a conference of its own, assistants on,
 * one project management member and more calls than the log shows on a page (50), so every new call
 * also pushes the page's oldest one out. Every run starts with exactly these calls.
 */
export const aiLogFixture = {
	conferenceId: 'e2e00000conference0000log',
	title: 'E2E AI Log Conference',
	management: { id: 'e2e-ailog-pm', given: 'Lena', family: 'Leitung', role: 'PROJECT_MANAGEMENT' },
	calls: 205,
	oldTool: 'e2e_old_tool'
} as const;

async function seedAiLog(db: NodePgDatabase) {
	const fixture = aiLogFixture;
	const conferenceId = await assistantConference(db, {
		id: fixture.conferenceId,
		title: fixture.title,
		people: [fixture.management],
		team: [fixture.management]
	});
	const now = Date.now();
	await db.insert(schema.mcpAuditEntry).values(
		Array.from({ length: fixture.calls }, (_, index) => ({
			conferenceId,
			userId: fixture.management.id,
			clientId: 'e2e-client',
			tool: fixture.oldTool,
			arguments: {},
			outcome: 'OK' as const,
			durationMs: 1,
			// an hour ago and older, a minute apart
			createdAt: new Date(now - 3_600_000 - index * 60_000)
		}))
	);
}
