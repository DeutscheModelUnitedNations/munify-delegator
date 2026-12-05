import {
	snakeCase,
	pgEnum,
	text,
	integer,
	boolean,
	index,
	uniqueIndex,
	timestamp,
	type UpdateDeleteAction
} from 'drizzle-orm/pg-core';
import { defaultIdAndTimestamps, implicitManyToMany } from './helpers';
import { schoolRef } from './schools';
import { user, userRef } from './users';
import { conferenceRef } from './conference';

/** A person's part in a conference, and who supervises whom. */

/**
 * The person's part in the conference a registration belongs to (`conferenceParticipant`), which
 * says the same as the row's `conferenceId` and `userId`. Supervision goes through it.
 */
export function participantRef(onDelete: UpdateDeleteAction = 'restrict') {
	return text()
		.notNull()
		.references(() => conferenceParticipant.id, { onDelete, onUpdate: 'cascade' });
}

/**
 * Where a formality stands. `NEEDS_HUMAN_REVIEW` is set by automation (the bank payment sync) for
 * something a person has to look at; once they have, it becomes one of the others.
 */
export const administrativeStatus = pgEnum('administrative_status', [
	'DONE',
	'PROBLEM',
	'PENDING',
	'NEEDS_HUMAN_REVIEW'
]);

export const mediaConsentStatus = pgEnum('media_consent_status', [
	'NOT_SET',
	'ALLOWED_ALL',
	'PARTIALLY_ALLOWED',
	'NOT_ALLOWED'
]);

/**
 * A person's part in a conference: one row per user and conference, created when they first
 * register there - as a delegate, single participant or supervisor - and kept while they take part.
 * It holds what is about the person rather than their seat (payment, postal documents, attendance,
 * the access card) and is what supervision links to, so a supervisor keeps their student however
 * the assignment moves them. `delegationMember`, `singleParticipant` and `conferenceSupervisor`
 * point here; `ensureConferenceParticipant` creates it.
 */
export const conferenceParticipant = snakeCase.table(
	'conference_participant',
	{
		...defaultIdAndTimestamps,
		userId: userRef('restrict'),
		conferenceId: conferenceRef('restrict'),
		paymentStatus: administrativeStatus().default('PENDING').notNull(),
		didAttend: boolean().default(false).notNull(),
		mediaConsentStatus: mediaConsentStatus().default('NOT_SET').notNull(),
		// The database column keeps the original typo; the code and the API do not.
		assignedDocumentNumber: integer('assigend_document_number'),
		accessCardId: text(),
		/**
		 * The number of the person's current printed NSA card (`nsaCard/`). Printing a new card raises
		 * it, so scanners refuse the earlier ones.
		 */
		nsaCardNumber: integer().default(1).notNull(),
		/**
		 * Participant care took the person out of the chats between participants (after a report);
		 * they still reach the team.
		 */
		messagingSuspended: boolean().default(false).notNull(),
		/** How far the person is in the steps of their postal registration: the information is read, */
		postalInfoRead: boolean().default(false).notNull(),
		/**
		 * their details were confirmed as this fingerprint (`detailsFingerprint`), which tells whether
		 * they changed since,
		 */
		postalConfirmedDetails: text(),
		/** and that they are, or are not, of age at the conference. */
		postalConfirmedOfAge: boolean(),
		/**
		 * When the documents were said to be in the post (`reportPostalSent`), by the person or a
		 * supervisor of theirs: their word, which changes no status. `null` while nobody did, or took
		 * it back.
		 */
		postalSentAt: timestamp({ precision: 3 }),
		/** Who said so: the person or one of their supervisors. */
		postalSentById: text().references(() => user.id, { onDelete: 'set null', onUpdate: 'cascade' }),
		/** When the first scan of the person's guardian sheet reached the team. Never cleared. */
		postalArrivedAt: timestamp({ precision: 3 }),
		/** Whether the person read what the fee payment is about, the first step of the payment page. */
		paymentInfoRead: boolean().default(false).notNull(),
		/**
		 * The person's own school, the only place a school of someone taking part is kept. Given when
		 * they apply (or carried over from their waiting list entry), changed by themselves or by
		 * participant care, and kept when the assignment merges delegations of several schools, so
		 * seats and metrics per school count people, not delegations.
		 */
		schoolId: schoolRef()
	},
	(table) => [
		// Shortened by hand: the name derived from the column list was 67 chars and
		// Postgres truncates identifiers at 63, which would leave the database and
		// this file permanently disagreeing on the index name.
		uniqueIndex('conference_participant_conference_id_doc_number_key').using(
			'btree',
			table.conferenceId.asc().nullsLast(),
			table.assignedDocumentNumber.asc().nullsLast()
		),
		// One card per person: Postgres lets any number of rows without a card share the NULL.
		uniqueIndex('conference_participant_conference_id_access_card_id_key').using(
			'btree',
			table.conferenceId.asc().nullsLast(),
			table.accessCardId.asc().nullsLast()
		),
		// every "rows of conference X" filter through the anchor starts here; the id lets the mail
		// sweep page through a conference's participants (`emailSnapshot.ts`)
		index('conference_participant_conference_id_id_idx').using(
			'btree',
			table.conferenceId.asc().nullsLast(),
			table.id.asc().nullsLast()
		),
		uniqueIndex('conference_participant_user_id_conference_id_key').using(
			'btree',
			table.userId.asc().nullsLast(),
			table.conferenceId.asc().nullsLast()
		)
	]
);

/**
 * The paper registration's three statuses of a person, kept only for the conversion to application
 * documents (`documentConversion.ts`), which runs when the server starts. The migration that took
 * them off `conferenceParticipant` copied them here; the next release drops the table. Without
 * relations or a handler, so it stays out of the GraphQL schema.
 */
export const legacyPostalStatus = snakeCase.table('legacy_postal_status', {
	conferenceParticipantId: text()
		.primaryKey()
		.references(() => conferenceParticipant.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
	termsAndConditions: administrativeStatus().notNull(),
	guardianConsent: administrativeStatus().notNull(),
	mediaConsent: administrativeStatus().notNull()
});

export const conferenceSupervisor = snakeCase.table(
	'conference_supervisor',
	{
		...defaultIdAndTimestamps,
		/** The supervisor's own part in the conference; it says which conference and who. */
		conferenceParticipantId: participantRef(),
		plansOwnAttendenceAtConference: boolean().notNull(),
		connectionCode: text().notNull()
	},
	(table) => [
		// Unique across conferences, so a code alone names its supervisor.
		uniqueIndex('conference_supervisor_connection_code_key').using(
			'btree',
			table.connectionCode.asc().nullsLast()
		),
		uniqueIndex('conference_supervisor_conference_participant_id_key').using(
			'btree',
			table.conferenceParticipantId.asc().nullsLast()
		)
	]
);

/**
 * Who supervises whom (`a` the supervisor, `b` the supervised person's `conferenceParticipant`).
 * It links people, not seats, so it outlives whatever registration the student holds.
 */
export const supervision = implicitManyToMany({
	name: 'supervision',
	a: () => conferenceSupervisor.id,
	b: () => conferenceParticipant.id
});
