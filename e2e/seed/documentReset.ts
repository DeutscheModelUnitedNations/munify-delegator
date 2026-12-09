/**
 * Fixtures for starting the documents over (e2e/documents/reset.spec.ts).
 *
 * A conference of its own with the documents unlocked and one published contract the guardians of
 * minors agree to, and three minor single participants who signed it, have their guardian sheet and
 * stand before sending it: Rita and Frida never downloaded theirs (Rita resets, Frida's first
 * download fixes her answers), Fritz downloaded his before. Every run resets what the spec changes.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, inArray } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedCustomConferenceRole } from '../../src/api/db/seed-data/conferenceRole';
import { makeSeedSingleParticipant } from '../../src/api/db/seed-data/singleParticipant';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { detailsFingerprint } from '../../src/routes/(authenticated)/dashboard/[conferenceId]/documents/postalDetails';
import { upsertConference } from './conference';
import { publishGuardianContract } from './documents';
import { upsertParticipant } from './participant';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const DOCUMENT_RESET = {
	conferenceId: 'e2e00000conference0000rst',
	roleId: 'e2e00000rstrole0000000001',
	ritaId: 'e2e-rst-rita',
	fridaId: 'e2e-rst-frida',
	fritzId: 'e2e-rst-fritz',
	documentId: 'e2e00000rstdocument000001',
	versionId: 'e2e00000rstversion0000001'
} as const;

export async function seedDocumentReset(db: NodePgDatabase) {
	const { conferenceId, roleId, ritaId, fridaId, fritzId, documentId, versionId } = DOCUMENT_RESET;
	await upsertConference(db, {
		id: conferenceId,
		title: 'E2E Document Reset Conference',
		state: 'PREPARATION',
		nations: {}
	});
	await db
		.update(schema.conference)
		.set({
			unlockDocuments: true,
			startConference: new Date('2027-03-01'),
			endConference: new Date('2027-03-04')
		})
		.where(eq(schema.conference.id, conferenceId));

	const person = (id: string, givenName: string) => ({
		...makeSeedUser(),
		...COMPLETE_PROFILE,
		apartment: null,
		id,
		givenName,
		familyName: 'Reset',
		// minors at the conference, who watched the sending guide before
		birthday: new Date('2012-04-01'),
		postalGuideCompletedAt: new Date()
	});
	const users = [person(ritaId, 'Rita'), person(fridaId, 'Frida'), person(fritzId, 'Fritz')];
	await upsertUsers(db, users);

	const role = {
		...makeSeedCustomConferenceRole({ conferenceId }),
		id: roleId,
		name: 'E2E Document Reset Role'
	};
	await db
		.insert(schema.conferenceRole)
		.values(role)
		.onConflictDoUpdate({ target: schema.conferenceRole.id, set: role });

	const participants = [];
	for (const user of users) {
		const participantId = await upsertParticipant(db, conferenceId, user.id);
		participants.push({ user, participantId });
		const single = {
			...makeSeedSingleParticipant({ conferenceParticipantId: participantId, applied: true }),
			id: `e2e00000rstsingle${user.givenName.toLowerCase().padStart(8, '0')}`,
			assignedRoleId: roleId
		};
		await db
			.insert(schema.singleParticipant)
			.values(single)
			.onConflictDoUpdate({ target: schema.singleParticipant.id, set: single });
		// past the steps before the documents, nothing sent
		await db
			.update(schema.conferenceParticipant)
			.set({
				postalInfoRead: true,
				postalConfirmedDetails: detailsFingerprint(user),
				postalConfirmedOfAge: false,
				postalSentAt: null,
				postalSentById: null,
				postalArrivedAt: null
			})
			.where(eq(schema.conferenceParticipant.id, participantId));
	}

	const ids = participants.map(({ participantId }) => participantId);
	await db.delete(schema.guardianSheet).where(inArray(schema.guardianSheet.participantId, ids));
	await db
		.delete(schema.documentSignature)
		.where(eq(schema.documentSignature.documentId, documentId));
	await db
		.delete(schema.documentProgress)
		.where(inArray(schema.documentProgress.participantId, ids));
	await publishGuardianContract({ db, conferenceId, documentId, versionId });

	for (const { user, participantId } of participants) {
		const [signature] = await db
			.insert(schema.documentSignature)
			.values({
				participantId,
				documentId,
				versionId,
				// signed in the app: a reset takes back those, never what the team recorded on paper
				via: 'DIGITAL',
				signerName: `${user.givenName} ${user.familyName}`,
				answers: {},
				signedAt: new Date(),
				detailsSnapshot: { placeholders: {}, minor: true }
			})
			.returning({ id: schema.documentSignature.id });
		const [sheet] = await db
			.insert(schema.guardianSheet)
			.values({
				participantId,
				guardianNames: ['Erika Muster'],
				downloadedAt: user.id === fritzId ? new Date() : null
			})
			.returning({ id: schema.guardianSheet.id });
		await db
			.insert(schema.guardianSheetSignature)
			.values({ sheetId: sheet.id, signatureId: signature.id });
	}
}
