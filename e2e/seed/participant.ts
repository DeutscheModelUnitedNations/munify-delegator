import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, eq } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedSingleParticipant } from '../../src/api/db/seed-data/singleParticipant';

/**
 * The person's `conferenceParticipant` row, created if they have none yet, as registering through
 * the app does. Returns its id.
 */
export async function upsertParticipant(db: NodePgDatabase, conferenceId: string, userId: string) {
	await db
		.insert(schema.conferenceParticipant)
		.values({ conferenceId, userId })
		.onConflictDoNothing();
	const [participant] = await db
		.select({ id: schema.conferenceParticipant.id })
		.from(schema.conferenceParticipant)
		.where(
			and(
				eq(schema.conferenceParticipant.conferenceId, conferenceId),
				eq(schema.conferenceParticipant.userId, userId)
			)
		);
	return participant.id;
}

/** An applied single participant holding `roleId`, updated in place on reruns. */
export async function upsertSeatedSingleParticipant(
	db: NodePgDatabase,
	options: { id: string; participantId: string; roleId: string }
) {
	const single = {
		...makeSeedSingleParticipant({ conferenceParticipantId: options.participantId, applied: true }),
		id: options.id,
		assignedRoleId: options.roleId
	};
	await db
		.insert(schema.singleParticipant)
		.values(single)
		.onConflictDoUpdate({ target: schema.singleParticipant.id, set: single });
}

/**
 * A supervisor registration of `userId` (updated in place on reruns) supervising the participant
 * row `supervisedParticipantId`.
 */
export async function upsertSupervisorOf(
	db: NodePgDatabase,
	options: {
		id: string;
		conferenceId: string;
		userId: string;
		connectionCode: string;
		supervisedParticipantId: string;
	}
) {
	const supervisor = {
		id: options.id,
		conferenceParticipantId: await upsertParticipant(db, options.conferenceId, options.userId),
		plansOwnAttendenceAtConference: true,
		connectionCode: options.connectionCode
	};
	await db
		.insert(schema.conferenceSupervisor)
		.values(supervisor)
		.onConflictDoUpdate({ target: schema.conferenceSupervisor.id, set: supervisor });
	await db
		.insert(schema.supervision)
		.values({ a: supervisor.id, b: options.supervisedParticipantId })
		.onConflictDoNothing();
}
