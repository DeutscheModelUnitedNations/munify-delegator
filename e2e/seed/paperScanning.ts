/**
 * Fixtures for the paper scanning specs (e2e/team/paper-scanning.spec.ts,
 * e2e/team/paper-camera.spec.ts).
 *
 * A conference of its own, with participant care and Grace, a minor single participant with a seat, and
 * a second one with the same participant care and Alan, also a minor, whose pages come in one stack
 * with hers. Ada, a minor in Grace's conference, has her guardian sheet read with the camera. Each
 * conference has a published contract the guardians sign as well, which all three signed, so they
 * can print their guardian sheets. Every run removes their guardian sheets, scans and the scanner
 * logins, and resets the conferences to the default layouts.
 */
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import * as schema from '../../src/api/db/schema';
import { makeSeedCustomConferenceRole } from '../../src/api/db/seed-data/conferenceRole';
import { makeSeedSingleParticipant } from '../../src/api/db/seed-data/singleParticipant';
import { makeSeedTeamMember } from '../../src/api/db/seed-data/teamMember';
import { makeSeedUser } from '../../src/api/db/seed-data/user';
import { upsertConference } from './conference';
import { publishGuardianContract } from './documents';
import { upsertParticipant } from './participant';
import { COMPLETE_PROFILE, upsertUsers } from './user';

export const E2E_PAPER_CONFERENCE_ID = 'e2e00000conference0000017';
export const E2E_PAPER_SECOND_CONFERENCE_ID = 'e2e00000conference0000018';
export const E2E_PAPER_CARE_ID = 'e2e-paper-care';
export const E2E_PAPER_GRACE_ID = 'e2e-paper-grace';
export const E2E_PAPER_ALAN_ID = 'e2e-paper-alan';
/** Read with the camera (e2e/team/paper-camera.spec.ts), beside Grace in her conference. */
export const E2E_PAPER_ADA_ID = 'e2e-paper-ada';

/** Each conference's contract, which the guardians of minors sign as well. */
const CONTRACTS = {
	[E2E_PAPER_CONFERENCE_ID]: {
		documentId: 'e2e00000paperdocument0001',
		versionId: 'e2e00000paperdocversion01'
	},
	[E2E_PAPER_SECOND_CONFERENCE_ID]: {
		documentId: 'e2e00000paperdocument0002',
		versionId: 'e2e00000paperdocversion02'
	}
};

/** Who takes part where, in a seat of the conference's own role. */
const PARTS = [
	{
		userId: E2E_PAPER_GRACE_ID,
		conferenceId: E2E_PAPER_CONFERENCE_ID,
		title: 'E2E Paper Scanning Conference',
		roleId: 'e2e00000paperrole00000001',
		singleParticipantId: 'e2e00000papersingle000001'
	},
	{
		userId: E2E_PAPER_ALAN_ID,
		conferenceId: E2E_PAPER_SECOND_CONFERENCE_ID,
		title: 'E2E Second Paper Conference',
		roleId: 'e2e00000paperrole00000002',
		singleParticipantId: 'e2e00000papersingle000002'
	},
	{
		userId: E2E_PAPER_ADA_ID,
		conferenceId: E2E_PAPER_CONFERENCE_ID,
		title: 'E2E Paper Scanning Conference',
		roleId: 'e2e00000paperrole00000003',
		singleParticipantId: 'e2e00000papersingle000003'
	}
] as const;

export async function seedPaperScanning(db: NodePgDatabase) {
	await upsertUsers(db, [
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: E2E_PAPER_CARE_ID,
			givenName: 'E2E',
			familyName: 'PaperCare'
		},
		// minors: their guardians sign a sheet for the contract
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: E2E_PAPER_GRACE_ID,
			givenName: 'Grace',
			familyName: 'Hopper',
			birthday: new Date('2012-12-09')
		},
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: E2E_PAPER_ALAN_ID,
			givenName: 'Alan',
			familyName: 'Turing',
			birthday: new Date('2013-06-23')
		},
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: E2E_PAPER_ADA_ID,
			givenName: 'Ada',
			familyName: 'Lovelace',
			birthday: new Date('2012-12-10')
		}
	]);
	await db.delete(schema.scannerAccess).where(eq(schema.scannerAccess.userId, E2E_PAPER_CARE_ID));
	for (const part of PARTS) await seedPart({ db, part });
}

/** The conference's contract, published once; a run starts without anybody's signature of it. */
async function seedContract({
	db,
	conferenceId
}: {
	db: NodePgDatabase;
	conferenceId: keyof typeof CONTRACTS;
}) {
	const { documentId, versionId } = CONTRACTS[conferenceId];
	await publishGuardianContract({ db, conferenceId, documentId, versionId });
}

/** A conference with participant care and one person in it, nothing of whose paper is in yet. */
async function seedPart({
	db,
	part: { userId, conferenceId, title, roleId, singleParticipantId }
}: {
	db: NodePgDatabase;
	part: (typeof PARTS)[number];
}) {
	await upsertConference(db, { id: conferenceId, title, state: 'PREPARATION', nations: {} });
	await db
		.update(schema.conference)
		.set({ unlockPostals: true, documentLayouts: null })
		.where(eq(schema.conference.id, conferenceId));
	await seedContract({ db, conferenceId });
	// a team row of its own in each conference: `upsertTeamMember` keys it by the user alone, which would
	// move one row between them (and a team row's conference never changes)
	const care = {
		...makeSeedTeamMember({ conferenceId, userId: E2E_PAPER_CARE_ID, role: 'PARTICIPANT_CARE' }),
		id: `e2e-team-${conferenceId.slice(-2)}-${E2E_PAPER_CARE_ID}`
	};
	await db
		.insert(schema.teamMember)
		.values(care)
		.onConflictDoUpdate({
			target: [schema.teamMember.conferenceId, schema.teamMember.userId],
			set: { role: care.role }
		});

	const role = {
		...makeSeedCustomConferenceRole({ conferenceId }),
		id: roleId,
		name: `E2E Paper Role ${roleId.slice(-1)}`
	};
	await db
		.insert(schema.conferenceRole)
		.values(role)
		.onConflictDoUpdate({ target: schema.conferenceRole.id, set: role });

	const participantId = await upsertParticipant(db, conferenceId, userId);
	const single = {
		...makeSeedSingleParticipant({ conferenceParticipantId: participantId, applied: true }),
		id: singleParticipantId,
		assignedRoleId: role.id
	};
	await db
		.insert(schema.singleParticipant)
		.values(single)
		.onConflictDoUpdate({ target: schema.singleParticipant.id, set: single });

	// nothing of their paper in: sheets first (their readings name scans), then the signatures
	await db
		.delete(schema.guardianSheet)
		.where(eq(schema.guardianSheet.participantId, participantId));
	await db
		.delete(schema.documentSignature)
		.where(eq(schema.documentSignature.participantId, participantId));
	await db
		.delete(schema.postalScan)
		.where(eq(schema.postalScan.conferenceParticipantId, participantId));
	await db
		.update(schema.conferenceParticipant)
		.set({ mediaConsentStatus: 'NOT_SET', postalArrivedAt: null })
		.where(eq(schema.conferenceParticipant.id, participantId));

	// signed on paper, so the guardian sheet can be printed
	const { documentId, versionId } = CONTRACTS[conferenceId];
	await db.insert(schema.documentSignature).values({
		participantId,
		documentId,
		versionId,
		via: 'PAPER',
		answers: {},
		signedAt: new Date(),
		detailsSnapshot: { placeholders: {}, minor: true }
	});
}
