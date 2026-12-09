/**
 * Fixtures for the postal registration deadline (e2e/dashboard/postal-deadline.spec.ts).
 *
 * A conference of its own in preparation with payments and the postal registration unlocked and
 * fixed payment and postal deadlines, Polly, an adult single participant with a seat who has not
 * read the postal registration yet, and Pete from project management. The specs only read.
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

export const POSTAL_DEADLINE = {
	conferenceId: 'e2e00000conference0000pdl',
	roleId: 'e2e00000pdlrole0000000001',
	documentId: 'e2e00000pdldocument000001',
	versionId: 'e2e00000pdlversion0000001',
	singleParticipantId: 'e2e00000pdlsingle00000001',
	teamMemberId: 'e2e00000pdlteammember0001',
	pollyId: 'e2e-pdl-polly',
	managementId: 'e2e-pdl-management',
	/** The browser's clock before both deadlines */
	beforeDeadlines: '2027-01-25T10:00:00Z',
	/** The browser's clock after the postal deadline */
	afterPostalDeadline: '2027-02-10T10:00:00Z'
} as const;

export async function seedPostalDeadline(db: NodePgDatabase) {
	const {
		conferenceId,
		roleId,
		documentId,
		versionId,
		singleParticipantId,
		teamMemberId,
		pollyId,
		managementId
	} = POSTAL_DEADLINE;
	await upsertConference(db, {
		id: conferenceId,
		title: 'E2E Postal Deadline Conference',
		state: 'PREPARATION',
		nations: {}
	});
	// Fixed dates, so what the specs read does not move with the day of the run
	await db
		.update(schema.conference)
		.set({
			unlockPayments: true,
			unlockDocuments: true,
			assignmentReleased: true,
			assignmentReleasedAt: new Date('2027-01-12T10:00:00Z'),
			timezone: 'Europe/Berlin',
			applicationDeadline: new Date('2027-01-10T22:59:00Z'),
			paymentDeadline: new Date('2027-02-01T22:59:00Z'),
			postalDeadline: new Date('2027-02-08T22:59:00Z'),
			startConference: new Date('2027-03-10T00:00:00Z'),
			endConference: new Date('2027-03-12T00:00:00Z')
		})
		.where(eq(schema.conference.id, conferenceId));

	await upsertUsers(db, [
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: pollyId,
			givenName: 'Polly',
			familyName: 'Deadline',
			birthday: new Date('1995-04-01')
		},
		{
			...makeSeedUser(),
			...COMPLETE_PROFILE,
			id: managementId,
			givenName: 'Pete',
			familyName: 'Management'
		}
	]);

	const teamMember = {
		...makeSeedTeamMember({ conferenceId, userId: managementId, role: 'PROJECT_MANAGEMENT' }),
		id: teamMemberId
	};
	await db
		.insert(schema.teamMember)
		.values(teamMember)
		.onConflictDoUpdate({ target: schema.teamMember.id, set: teamMember });

	const role = {
		...makeSeedCustomConferenceRole({ conferenceId }),
		id: roleId,
		name: 'E2E Postal Deadline Role'
	};
	await db
		.insert(schema.conferenceRole)
		.values(role)
		.onConflictDoUpdate({ target: schema.conferenceRole.id, set: role });

	// something to sign, so the documents have a step and their deadline
	await publishGuardianContract({ db, conferenceId, documentId, versionId });

	const participantId = await upsertParticipant(db, conferenceId, pollyId);
	// Neither paid nor sent: every formal step still open, the postal guide at its first step
	await db
		.update(schema.conferenceParticipant)
		.set({
			paymentStatus: 'PENDING',
			postalInfoRead: false,
			postalConfirmedDetails: null,
			postalConfirmedOfAge: null
		})
		.where(eq(schema.conferenceParticipant.id, participantId));
	const single = {
		...makeSeedSingleParticipant({ conferenceParticipantId: participantId, applied: true }),
		id: singleParticipantId,
		assignedRoleId: roleId
	};
	await db
		.insert(schema.singleParticipant)
		.values(single)
		.onConflictDoUpdate({ target: schema.singleParticipant.id, set: single });
}
