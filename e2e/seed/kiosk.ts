/**
 * Fixtures for kiosk mode (e2e/documents/kiosk.spec.ts, e2e/authorization/kiosk.spec.ts).
 *
 * A conference of its own with the documents unlocked and one published contract for single
 * participants, participant care (Carla), a reviewer (Rudi, who may not hand over a device) and two
 * adult single participants who have signed nothing yet: Kim finishes on a kiosk device, Kai is
 * used by the authorization spec. Every run ends any kiosk session and takes back what was signed.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq, inArray } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedCustomConferenceRole } from '../../src/api/db/seed-data/conferenceRole';
import { makeSeedSingleParticipant } from '../../src/api/db/seed-data/singleParticipant';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertConference } from './conference';
import { publishGuardianContract } from './documents';
import { upsertParticipant } from './participant';
import { upsertTeamMember } from './teamMember';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const KIOSK = {
	conferenceId: 'e2e00000conference0000ksk',
	roleId: 'e2e00000kskrole0000000001',
	careId: 'e2e-ksk-carla',
	reviewerId: 'e2e-ksk-rudi',
	kimId: 'e2e-ksk-kim',
	kaiId: 'e2e-ksk-kai',
	documentId: 'e2e00000kskdocument000001',
	versionId: 'e2e00000kskversion0000001'
} as const;

export async function seedKiosk(db: NodePgDatabase) {
	const { conferenceId, roleId, careId, reviewerId, kimId, kaiId, documentId, versionId } = KIOSK;
	await upsertConference(db, {
		id: conferenceId,
		title: 'E2E Kiosk Conference',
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

	const person = ({ id, givenName }: { id: string; givenName: string }) => ({
		...makeSeedUser(),
		...COMPLETE_PROFILE,
		apartment: null,
		id,
		givenName,
		familyName: 'Kiosk',
		birthday: new Date('1999-04-01')
	});
	await upsertUsers(db, [
		person({ id: careId, givenName: 'Carla' }),
		person({ id: reviewerId, givenName: 'Rudi' }),
		person({ id: kimId, givenName: 'Kim' }),
		person({ id: kaiId, givenName: 'Kai' })
	]);
	await upsertTeamMember(db, conferenceId, careId, 'PARTICIPANT_CARE');
	await upsertTeamMember(db, conferenceId, reviewerId, 'REVIEWER');

	const role = {
		...makeSeedCustomConferenceRole({ conferenceId }),
		id: roleId,
		name: 'E2E Kiosk Role'
	};
	await db
		.insert(schema.conferenceRole)
		.values(role)
		.onConflictDoUpdate({ target: schema.conferenceRole.id, set: role });

	const participantIds = [];
	for (const userId of [kimId, kaiId]) {
		const participantId = await upsertParticipant(db, conferenceId, userId);
		participantIds.push(participantId);
		const single = {
			...makeSeedSingleParticipant({ conferenceParticipantId: participantId, applied: true }),
			id: `e2e00000ksksingle${userId.slice(-3).padStart(8, '0')}`,
			assignedRoleId: roleId
		};
		await db
			.insert(schema.singleParticipant)
			.values(single)
			.onConflictDoUpdate({ target: schema.singleParticipant.id, set: single });
		// nothing done yet: the flow starts at its beginning
		await db
			.update(schema.conferenceParticipant)
			.set({ postalInfoRead: false, postalConfirmedDetails: null, postalConfirmedOfAge: null })
			.where(eq(schema.conferenceParticipant.id, participantId));
	}

	await db
		.delete(schema.kioskSession)
		.where(inArray(schema.kioskSession.participantId, participantIds));
	await db
		.delete(schema.documentSignature)
		.where(eq(schema.documentSignature.documentId, documentId));
	await db
		.delete(schema.documentProgress)
		.where(inArray(schema.documentProgress.participantId, participantIds));
	await publishGuardianContract({ db, conferenceId, documentId, versionId });
}
