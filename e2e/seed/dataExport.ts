/**
 * Fixtures for the personal data export (e2e/authorization/data-export.spec.ts).
 *
 * A participant of the main conference with a care note, and a possible duplicate of theirs that
 * participant care decided: the export must hold the note, and neither the other account's id nor
 * the deciding team member's. Every run starts without exports of theirs.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, or } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertParticipant } from './participant';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const DATA_EXPORT = {
	subjectId: 'e2e-data-export-subject',
	/** The other account of the possible duplicate; sorts before the subject, as the pair wants */
	otherId: 'e2e-data-export-other',
	careNote: 'E2E care note for the data export',
	duplicateId: 'e2e00000dataexportduplic1'
} as const;

export async function seedDataExport(
	db: NodePgDatabase,
	{ conferenceId, decidedById }: { conferenceId: string; decidedById: string }
) {
	await upsertUsers(db, [
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: DATA_EXPORT.subjectId,
			givenName: 'Dana',
			familyName: 'Export',
			globalNotes: DATA_EXPORT.careNote
		},
		{ ...makeSeedUser(), id: DATA_EXPORT.otherId, givenName: 'Dana', familyName: 'Exports' }
	]);
	await upsertParticipant(db, conferenceId, DATA_EXPORT.subjectId);

	// every pair of the subject: matching pairs them with other e2e users of the same profile data
	await db
		.delete(schema.possibleDuplicate)
		.where(
			or(
				eq(schema.possibleDuplicate.userId, DATA_EXPORT.subjectId),
				eq(schema.possibleDuplicate.candidateId, DATA_EXPORT.subjectId)
			)
		);
	await db.insert(schema.possibleDuplicate).values({
		id: DATA_EXPORT.duplicateId,
		userId: DATA_EXPORT.otherId,
		candidateId: DATA_EXPORT.subjectId,
		score: 0.9,
		reasons: ['name'],
		status: 'DISMISSED',
		decidedById,
		decidedAt: new Date()
	});

	await db
		.delete(schema.personalDataExport)
		.where(eq(schema.personalDataExport.subjectUserId, DATA_EXPORT.subjectId));
}
