/**
 * Fixtures for tidying up schools over MCP (e2e/authorization/mcp-schools.spec.ts).
 *
 * Two spellings of one school in the MCP conference (`seedMcp`): the delegate names the first, a
 * waiting list entrant the second. The first holds a contact person and notes, which must never
 * reach an assistant. Every run restores both, since the spec merges them.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { E2E_MCP_CONFERENCE_ID, E2E_MCP_DELEGATE_ID } from './mcp';
import { upsertParticipant } from './participant';
import { upsertUsers } from './user';

export const E2E_MCP_SCHOOL_ID = 'e2e00000mcpschool00000001';
export const E2E_MCP_SCHOOL_DUPLICATE_ID = 'e2e00000mcpschool00000002';
/** What the school's contact person and notes hold, which no answer may contain. */
export const E2E_MCP_SCHOOL_CONTACT_NAME = 'Kontaktgeheim';
export const E2E_MCP_SCHOOL_NOTES = 'Schulnotiz nur für das Team';
const E2E_MCP_WAITING_ID = 'e2e-mcp-school-waiting';

export async function seedMcpSchools(db: NodePgDatabase) {
	const schools = [
		{
			id: E2E_MCP_SCHOOL_ID,
			name: 'Goethe-Gymnasium Bonn',
			city: 'Bonn',
			street: null,
			zip: null,
			contactName: E2E_MCP_SCHOOL_CONTACT_NAME,
			contactEmail: 'kontakt@schule.example',
			notes: E2E_MCP_SCHOOL_NOTES
		},
		{
			id: E2E_MCP_SCHOOL_DUPLICATE_ID,
			name: 'goethe gymnasium bonn',
			city: null,
			street: null,
			zip: null,
			contactName: null,
			contactEmail: null,
			notes: null
		}
	];
	for (const school of schools) {
		await db
			.insert(schema.school)
			.values(school)
			.onConflictDoUpdate({ target: schema.school.id, set: school });
	}

	const participantId = await upsertParticipant(db, E2E_MCP_CONFERENCE_ID, E2E_MCP_DELEGATE_ID);
	await db
		.update(schema.conferenceParticipant)
		.set({ schoolId: E2E_MCP_SCHOOL_ID })
		.where(eq(schema.conferenceParticipant.id, participantId));

	await upsertUsers(db, [{ ...makeSeedUser(), id: E2E_MCP_WAITING_ID }]);
	const entry = {
		id: 'e2e00000mcpschoolwaiting01',
		conferenceId: E2E_MCP_CONFERENCE_ID,
		userId: E2E_MCP_WAITING_ID,
		schoolId: E2E_MCP_SCHOOL_DUPLICATE_ID,
		experience: 'Keine',
		motivation: 'Dabei sein'
	};
	await db
		.insert(schema.waitingListEntry)
		.values(entry)
		.onConflictDoUpdate({ target: schema.waitingListEntry.id, set: entry });
}
