/**
 * Fixtures for guardian sheets in the post (e2e/dashboard/postal-shipments.spec.ts).
 *
 * A conference of its own with the documents unlocked and one published contract the guardians of
 * minors agree to: Pia, a minor single participant who signed it and printed her guardian sheet,
 * standing before sending it; Sam, a supervisor who does not come along, with two students who
 * printed theirs, Sven (nothing sent) and Sina (sent a month ago, never arrived: possibly lost); and
 * Cara of participant care. Every run resets what the spec changes.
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
import { upsertTeamMember } from './teamMember';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const POSTAL_SHIPMENTS = {
	conferenceId: 'e2e00000conference0000pst',
	roleId: 'e2e00000pstrole0000000001',
	supervisorId: 'e2e00000pstsupervisor0001',
	piaId: 'e2e-pst-pia',
	samId: 'e2e-pst-sam',
	svenId: 'e2e-pst-sven',
	sinaId: 'e2e-pst-sina',
	caraId: 'e2e-pst-cara',
	documentId: 'e2e00000pstdocument000001',
	versionId: 'e2e00000pstversion0000001'
} as const;

const DAY = 24 * 60 * 60 * 1000;

export async function seedPostalShipments(db: NodePgDatabase) {
	const { conferenceId, roleId, supervisorId, piaId, samId, svenId, sinaId, caraId } =
		POSTAL_SHIPMENTS;
	await upsertConference(db, {
		id: conferenceId,
		title: 'E2E Postal Shipments Conference',
		state: 'PREPARATION',
		nations: {}
	});
	await db
		.update(schema.conference)
		.set({
			unlockDocuments: true,
			postalLostAfterDays: 14,
			startConference: new Date('2027-03-01'),
			endConference: new Date('2027-03-04')
		})
		.where(eq(schema.conference.id, conferenceId));

	const person = (id: string, givenName: string, familyName: string) => ({
		...makeSeedUser(),
		...COMPLETE_PROFILE,
		apartment: null,
		id,
		givenName,
		familyName,
		// minors at the conference: their guardians agree on a sheet
		birthday: new Date('2012-04-01')
	});
	// watched the sending guide before: its step is passed, the address and the post step remain
	const pia = { ...person(piaId, 'Pia', 'Post'), postalGuideCompletedAt: new Date() };
	await upsertUsers(db, [
		pia,
		person(samId, 'Sam', 'Supervisor'),
		person(svenId, 'Sven', 'Student'),
		person(sinaId, 'Sina', 'Student'),
		person(caraId, 'Cara', 'Care')
	]);
	await upsertTeamMember(db, conferenceId, caraId, 'PARTICIPANT_CARE');

	const role = {
		...makeSeedCustomConferenceRole({ conferenceId }),
		id: roleId,
		name: 'E2E Postal Shipments Role'
	};
	await db
		.insert(schema.conferenceRole)
		.values(role)
		.onConflictDoUpdate({ target: schema.conferenceRole.id, set: role });

	const participants = {
		pia: await upsertParticipant(db, conferenceId, piaId),
		sam: await upsertParticipant(db, conferenceId, samId),
		sven: await upsertParticipant(db, conferenceId, svenId),
		sina: await upsertParticipant(db, conferenceId, sinaId)
	};
	for (const [name, participantId] of [
		['pia', participants.pia],
		['sven', participants.sven],
		['sina', participants.sina]
	] as const) {
		const single = {
			...makeSeedSingleParticipant({ conferenceParticipantId: participantId, applied: true }),
			id: `e2e00000pstsingle000${name}`,
			assignedRoleId: roleId
		};
		await db
			.insert(schema.singleParticipant)
			.values(single)
			.onConflictDoUpdate({ target: schema.singleParticipant.id, set: single });
	}

	// Pia stands before sending; nothing of anybody's arrived
	const fresh = {
		postalSentAt: null,
		postalSentById: null,
		postalArrivedAt: null
	} as const;
	await db
		.update(schema.conferenceParticipant)
		.set(fresh)
		.where(inArray(schema.conferenceParticipant.id, Object.values(participants)));
	await db
		.update(schema.conferenceParticipant)
		.set({
			postalInfoRead: true,
			postalConfirmedDetails: detailsFingerprint(pia),
			postalConfirmedOfAge: false
		})
		.where(eq(schema.conferenceParticipant.id, participants.pia));
	await db
		.update(schema.conferenceParticipant)
		.set({ postalSentAt: new Date(Date.now() - 30 * DAY), postalSentById: samId })
		.where(eq(schema.conferenceParticipant.id, participants.sina));

	const supervisor = {
		id: supervisorId,
		conferenceParticipantId: participants.sam,
		plansOwnAttendenceAtConference: false,
		connectionCode: 'PSTSUPSAM'
	};
	await db
		.insert(schema.conferenceSupervisor)
		.values(supervisor)
		.onConflictDoUpdate({ target: schema.conferenceSupervisor.id, set: supervisor });
	await db
		.insert(schema.supervision)
		.values([
			{ a: supervisorId, b: participants.sven },
			{ a: supervisorId, b: participants.sina }
		])
		.onConflictDoNothing();

	await seedGuardianSheets(db, participants);
}

/** The contract, Pia's signature of it, and a current guardian sheet for Pia, Sven and Sina. */
async function seedGuardianSheets(
	db: NodePgDatabase,
	participants: { pia: string; sven: string; sina: string }
) {
	const { conferenceId, documentId, versionId } = POSTAL_SHIPMENTS;
	const people = [participants.pia, participants.sven, participants.sina];
	await db.delete(schema.guardianSheet).where(inArray(schema.guardianSheet.participantId, people));
	await db
		.delete(schema.documentSignature)
		.where(eq(schema.documentSignature.documentId, documentId));

	await publishGuardianContract({ db, conferenceId, documentId, versionId });

	const [signature] = await db
		.insert(schema.documentSignature)
		.values({
			participantId: participants.pia,
			documentId,
			versionId,
			via: 'PAPER',
			answers: {},
			signedAt: new Date(),
			detailsSnapshot: { placeholders: {}, minor: true }
		})
		.returning({ id: schema.documentSignature.id });
	const sheets = await db
		.insert(schema.guardianSheet)
		.values(people.map((participantId) => ({ participantId, guardianNames: ['Erika Muster'] })))
		.returning({ id: schema.guardianSheet.id, participantId: schema.guardianSheet.participantId });
	const piaSheet = sheets.find((sheet) => sheet.participantId === participants.pia);
	if (signature && piaSheet)
		await db
			.insert(schema.guardianSheetSignature)
			.values({ sheetId: piaSheet.id, signatureId: signature.id });
}
