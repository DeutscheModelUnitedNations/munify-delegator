/**
 * What the chat fixtures (e2e/seed/messages.ts, e2e/seed/groupChats.ts) share about their people:
 * the participant row each chat names, and the name each signs in with.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../src/api/db/schema';

/** A fixture's people as they sign in. */
interface FixturePerson {
	id: string;
	given: string;
	family: string;
}

/**
 * The name a person of a fixture signs in with: the login refreshes the account's name from the
 * provider's claims, and the specs look for the seeded one.
 */
export function claimsOf(people: readonly FixturePerson[]) {
	return (userId: string) => {
		const person = people.find((candidate) => candidate.id === userId);
		return person ? { given_name: person.given, family_name: person.family } : {};
	};
}

/** The person's participant row in the fixture's conference, messaging not suspended. */
export async function upsertChatParticipant({
	db,
	fixture,
	userId
}: {
	db: NodePgDatabase;
	fixture: { conferenceId: string; participantId: (userId: string) => string };
	userId: string;
}) {
	const id = fixture.participantId(userId);
	const row = { id, conferenceId: fixture.conferenceId, userId, messagingSuspended: false };
	await db
		.insert(schema.conferenceParticipant)
		.values(row)
		.onConflictDoUpdate({ target: schema.conferenceParticipant.id, set: row });
	return id;
}
