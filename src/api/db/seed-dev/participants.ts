import { faker } from '@faker-js/faker';
import type * as schema from '../schema';
import type { ConferenceSeed } from './context';
import { seedSchoolId } from './schools';

/**
 * Row builders for the ways a person takes part in a conference. Personas and crowd go through
 * the same functions, so both satisfy the same invariants: one head delegate per delegation, the
 * role applications ranked without gaps, a seat count that covers an applied delegation.
 */

const APPLICATION_TEXTS = {
	motivation: () => faker.lorem.sentences(2),
	experience: () => faker.helpers.arrayElement(['Keine', 'Zwei Schul-MUNs', faker.lorem.sentence()])
};

export interface MemberPlan {
	userId: string;
	head?: boolean;
	committeeId?: string | null;
}

export type RolePreference = { nation: string } | { nonStateActorId: string };

export interface DelegationPlan {
	/** Readable suffix for personas; crowd rows get a random id. */
	id?: string;
	entryCode?: string;
	applied: boolean;
	members: MemberPlan[];
	nation?: string;
	nonStateActorId?: string;
	preferences?: RolePreference[];
	/** Leaves the application texts empty, as a freshly created delegation has them. */
	withoutTexts?: boolean;
}

/** Entry codes use the app's alphabet, so a seeded one looks like one the app generated. */
const entryCode = () => faker.string.fromCharacters('6789BCDFGHJKLMNPQRTW', 6);

export function addDelegation({ cs, plan }: { cs: ConferenceSeed; plan: DelegationPlan }) {
	const delegationId = plan.id ? cs.rowId(plan.id) : faker.database.mongodbObjectId();
	const fixedCode = plan.entryCode;
	cs.batch.delegation.push({
		id: delegationId,
		conferenceId: cs.id,
		// Fixed codes go through `uniqueCode` too, so a random one drawn later cannot repeat them.
		entryCode: cs.uniqueCode(fixedCode ? () => fixedCode : entryCode),
		applied: plan.applied,
		motivation: plan.withoutTexts ? null : APPLICATION_TEXTS.motivation(),
		experience: plan.withoutTexts ? null : APPLICATION_TEXTS.experience(),
		assignedRoleId: plan.nation ? cs.nationRoleId(plan.nation) : (plan.nonStateActorId ?? null)
	});
	// Most delegations come from one school: every member names it as their own.
	const schoolId = plan.withoutTexts ? null : seedSchoolId(cs.batch);

	const memberIds = new Map<string, string>();
	plan.members.forEach((member, index) => {
		const memberId = plan.id
			? cs.rowId(`${plan.id}-member-${index}`)
			: faker.database.mongodbObjectId();
		memberIds.set(member.userId, memberId);
		const participant = cs.participant(member.userId);
		const participantId = participant.id;
		participant.schoolId = schoolId;
		cs.participantOfRow.set(memberId, participantId);
		cs.batch.delegationMember.push({
			id: memberId,
			delegationId,
			conferenceParticipantId: participantId,
			isHeadDelegate: member.head ?? index === 0,
			assignedCommitteeId: member.committeeId ?? null
		});
	});

	(plan.preferences ?? []).forEach((preference, index) => {
		cs.batch.roleApplication.push({
			delegationId,
			// Ranks run 1..n, as `normalizeRoleApplicationRanks` keeps them.
			rank: index + 1,
			roleId:
				'nation' in preference ? cs.nationRoleId(preference.nation) : preference.nonStateActorId
		});
	});

	if (plan.nation) {
		cs.nationDelegations.push({
			delegationId,
			nation: plan.nation,
			members: plan.members.map((member) => ({
				userId: member.userId,
				committeeId: member.committeeId ?? null
			}))
		});
	}
	if (plan.nation || plan.nonStateActorId) {
		cs.acceptedUsers.push(...plan.members.map((member) => member.userId));
	}
	return { delegationId, memberIds };
}

export interface SinglePlan {
	id?: string;
	userId: string;
	applied: boolean;
	roleId?: string;
	preferences?: string[];
	withoutTexts?: boolean;
}

export function addSingle({ cs, plan }: { cs: ConferenceSeed; plan: SinglePlan }) {
	const singleId = plan.id ? cs.rowId(plan.id) : faker.database.mongodbObjectId();
	const participant = cs.participant(plan.userId);
	const participantId = participant.id;
	participant.schoolId = plan.withoutTexts ? null : seedSchoolId(cs.batch);
	cs.participantOfRow.set(singleId, participantId);
	cs.batch.singleParticipant.push({
		id: singleId,
		conferenceParticipantId: participantId,
		applied: plan.applied,
		motivation: plan.withoutTexts ? null : APPLICATION_TEXTS.motivation(),
		experience: plan.withoutTexts ? null : APPLICATION_TEXTS.experience(),
		assignedRoleId: plan.roleId ?? null
	});
	for (const roleId of plan.preferences ?? []) {
		cs.batch.singleParticipantRoleWish.push({ a: roleId, b: singleId });
	}
	if (plan.roleId) cs.acceptedUsers.push(plan.userId);
	return singleId;
}

export interface SupervisorPlan {
	id?: string;
	userId: string;
	code?: string;
	attends: boolean;
	memberIds?: string[];
	singleIds?: string[];
}

export function addSupervisor({ cs, plan }: { cs: ConferenceSeed; plan: SupervisorPlan }) {
	const supervisorId = plan.id ? cs.rowId(plan.id) : faker.database.mongodbObjectId();
	const fixedCode = plan.code;
	const participant = cs.participant(plan.userId);
	participant.schoolId =
		faker.helpers.maybe(() => seedSchoolId(cs.batch), { probability: 0.8 }) ?? null;
	cs.batch.conferenceSupervisor.push({
		id: supervisorId,
		conferenceParticipantId: participant.id,
		plansOwnAttendenceAtConference: plan.attends,
		// Connection codes are unique across conferences, so a fixed one names one conference.
		connectionCode: cs.world.uniqueCode(fixedCode ? () => fixedCode : entryCode)
	});
	// Supervision links the people behind the registrations.
	for (const rowId of [...(plan.memberIds ?? []), ...(plan.singleIds ?? [])]) {
		const participantId = cs.participantOfRow.get(rowId);
		if (participantId) cs.batch.supervision.push({ a: supervisorId, b: participantId });
	}
	return supervisorId;
}

export type StatusPlan = Partial<
	Pick<
		typeof schema.conferenceParticipant.$inferInsert,
		| 'paymentStatus'
		| 'termsAndConditions'
		| 'guardianConsent'
		| 'mediaConsent'
		| 'mediaConsentStatus'
		| 'didAttend'
		| 'accessCardId'
		| 'postalSentAt'
		| 'postalSentById'
	>
> & { withDocumentNumber?: boolean; withAccessCard?: boolean };

/** Fills in the person's status in the conference; returns their `conferenceParticipant` id. */
export function addStatus({
	cs,
	userId,
	plan
}: {
	cs: ConferenceSeed;
	userId: string;
	plan: StatusPlan;
}) {
	const { withDocumentNumber, withAccessCard, ...status } = plan;
	const row = cs.participant(userId);
	Object.assign(row, {
		assignedDocumentNumber: withDocumentNumber ? ++cs.documentNumber : null,
		accessCardId: withAccessCard ? `CARD-${++cs.accessCardNumber}` : null,
		...status
	});
	return row.id;
}

/** Everything signed and paid, as most people are once the conference runs. */
export const allDone: StatusPlan = {
	paymentStatus: 'DONE',
	termsAndConditions: 'DONE',
	guardianConsent: 'DONE',
	mediaConsent: 'DONE',
	mediaConsentStatus: 'ALLOWED_ALL',
	withDocumentNumber: true
};

/** A payment reference as the app prints it: four groups of four unambiguous characters. */
const paymentReference = () =>
	faker.string.fromCharacters('ACDEFHJKMNPRTUVWXY3479', 16).replace(/(.{4})(?=.)/g, '$1-');

export function addPayment({
	cs,
	payerId,
	forUserIds,
	received,
	bankTransfers = []
}: {
	cs: ConferenceSeed;
	payerId: string;
	forUserIds: string[];
	received: boolean;
	/**
	 * Transfers the bank payment sync matched to the payment, with what it made of them; one naming
	 * several payments is given to each with the same `externalId`.
	 */
	bankTransfers?: {
		amount: number;
		result: (typeof schema.bankTransferResult.enumValues)[number];
		externalId?: number;
	}[];
}) {
	// The reference is the row's primary key, unique across conferences.
	const id = cs.world.uniqueCode(paymentReference);
	const createdAt = faker.date.recent({ days: 20 });
	const recievedAt = received ? faker.date.between({ from: createdAt, to: new Date() }) : null;
	cs.batch.paymentTransaction.push({
		id,
		payerParticipantId: cs.participant(payerId).id,
		amount: (cs.conference.feeAmount ?? 0) * forUserIds.length,
		createdAt,
		updatedAt: createdAt,
		recievedAt,
		transferReportedAt: crowdTransferReport({ payerId, createdAt, recievedAt })
	});
	for (const userId of forUserIds) {
		cs.batch.userReferenceInPaymentTransaction.push({
			paymentTransactionId: id,
			conferenceParticipantId: cs.participant(userId).id
		});
	}
	for (const bankTransfer of bankTransfers) {
		cs.batch.bankTransfer.push({
			// low, so the sync of a dev database reads the transactions after it
			externalId: bankTransfer.externalId ?? faker.number.int({ min: 1, max: 50 }),
			paymentTransactionId: id,
			amount: bankTransfer.amount,
			bookedAt: faker.date.between({ from: createdAt, to: new Date() }),
			// a school's association or a parent, as on most transfers
			counterparty: faker.helpers.arrayElement([
				`Förderverein ${faker.location.city()} e. V.`,
				faker.person.fullName()
			]),
			purpose: `Teilnahmebeitrag ${id} ${forUserIds.length} Pers.`,
			result: bankTransfer.result
		});
	}
}

/**
 * Whether and when the crowd's payers said they transferred, for the money-on-its-way statistics:
 * most before their money came, half of those still waiting. The personas' payments stay as their
 * scenarios describe them.
 */
function crowdTransferReport({
	payerId,
	createdAt,
	recievedAt
}: {
	payerId: string;
	createdAt: Date;
	recievedAt: Date | null;
}) {
	if (payerId.startsWith('dev-')) return null;
	if (recievedAt) {
		return faker.datatype.boolean(0.8)
			? faker.date.between({ from: createdAt, to: recievedAt })
			: null;
	}
	return faker.datatype.boolean(0.5)
		? faker.date.between({ from: createdAt, to: new Date() })
		: null;
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * The shipment of a person's documents, where the seed did not describe it: arrived when they
 * have a scan or a postal status set (a few days ago, mostly after being said to be sent), and
 * for the crowd's others now and then said to be sent, some of it long ago.
 */
export function withPostalShipment<R extends typeof schema.conferenceParticipant.$inferInsert>({
	row,
	scanned
}: {
	row: R;
	scanned: boolean;
}): R {
	if (row.postalSentAt !== undefined || row.postalArrivedAt !== undefined) return row;
	const statuses = [row.termsAndConditions, row.guardianConsent, row.mediaConsent];
	const arrived = scanned || statuses.some((status) => status && status !== 'PENDING');
	const persona = row.userId.startsWith('dev-');
	if (arrived) {
		const postalArrivedAt = new Date(Date.now() - faker.number.int({ min: 1, max: 30 }) * DAY);
		const reported = !persona && faker.datatype.boolean(0.7);
		return {
			...row,
			postalArrivedAt,
			postalSentAt: reported
				? new Date(postalArrivedAt.getTime() - faker.number.int({ min: 1, max: 9 }) * DAY)
				: null,
			postalSentById: reported ? row.userId : null
		};
	}
	if (persona || !faker.datatype.boolean(0.35)) return row;
	return {
		...row,
		postalSentAt: new Date(Date.now() - faker.number.int({ min: 0, max: 25 }) * DAY),
		postalSentById: row.userId
	};
}

/** Occasions the team took off the certificates: a scan there is recorded, never certified. */
const HIDDEN_FROM_CERTIFICATES = new Set(['Scanner-Test']);

/** Occasions at which the team hands out the access cards with the scan. */
const HANDS_OUT_CARDS = new Set(['Check-in Tag 1']);

export function addAttendance({
	cs,
	statusId,
	recordedById,
	occasions
}: {
	cs: ConferenceSeed;
	statusId: string;
	recordedById: string;
	occasions: string[];
}) {
	occasions.forEach((occasion, day) => {
		const timestamp = new Date(cs.startConference);
		timestamp.setDate(timestamp.getDate() + day);
		timestamp.setHours(8, faker.number.int({ min: 0, max: 59 }), 0, 0);
		// One session per occasion, shared by everybody who attended it
		const sessionId = `${cs.id}-attendance-${occasion}`;
		if (!cs.batch.attendanceSession.some((session) => session.id === sessionId)) {
			const startedAt = new Date(timestamp);
			startedAt.setHours(8, 0, 0, 0);
			const endedAt = new Date(startedAt);
			endedAt.setHours(18, 0, 0, 0);
			cs.batch.attendanceSession.push({
				id: sessionId,
				conferenceId: cs.id,
				occasion,
				mode: HANDS_OUT_CARDS.has(occasion) ? 'BADGE' : 'RECORD',
				startedAt,
				endedAt,
				createdById: recordedById,
				showOnCertificate: !HIDDEN_FROM_CERTIFICATES.has(occasion)
			});
		}
		cs.batch.attendanceEntry.push({
			conferenceParticipantId: statusId,
			sessionId,
			timestamp,
			recordedById
		});
	});
}
