import {
	snakeCase,
	pgEnum,
	text,
	timestamp,
	integer,
	doublePrecision,
	boolean,
	jsonb,
	type UpdateDeleteAction
} from 'drizzle-orm/pg-core';
import { defaultIdAndTimestamps } from './helpers';
import { fileRef } from './storedFile';

/** A conference. */

/**
 * A required reference to the conference a row belongs to. Every foreign key in the schema
 * cascades on update; what differs between tables is only how a delete of the parent behaves.
 * Functions rather than shared builders, so each table gets its own column instance.
 */
export function conferenceRef(onDelete: UpdateDeleteAction) {
	return text()
		.notNull()
		.references(() => conference.id, { onDelete, onUpdate: 'cascade' });
}

/**
 * A series of conferences of one organizer (MUN-SH, MUNBW), kept by system admins. Guide pages
 * shared beyond one conference reach only conferences with a series, never another organizer's
 * (`docs/plans/guide.md`).
 */
export const conferenceSeries = snakeCase.table('conference_series', {
	...defaultIdAndTimestamps,
	/** "MUN-SH". */
	name: text().notNull(),
	abbreviation: text().notNull()
});

/** A reference to a series; `restrict`, so a series still in use cannot be deleted. */
export function seriesRef() {
	return text().references(() => conferenceSeries.id, {
		onDelete: 'restrict',
		onUpdate: 'cascade'
	});
}

export const conferenceState = pgEnum('conference_state', [
	'PRE',
	'PARTICIPANT_REGISTRATION',
	'PREPARATION',
	'ACTIVE',
	'POST'
]);

export const conference = snakeCase.table('conference', {
	...defaultIdAndTimestamps,
	title: text().notNull(),
	longTitle: text(),
	location: text(),
	/**
	 * The conference's language, one of `CONFERENCE_LANGUAGES`: its nations are filed and printed in
	 * it on the nametag tables, so everyone is sent to the same table whatever language their own
	 * interface uses. Anything else (older free-text values) reads as German.
	 */
	language: text(),
	website: text(),
	endConference: timestamp({ precision: 3 }).notNull(),
	applicationDeadline: timestamp({ precision: 3 }).notNull(),
	startConference: timestamp({ precision: 3 }).notNull(),
	state: conferenceState().default('PRE').notNull(),
	imageFileId: fileRef(),
	linkToPreparationGuide: text(),
	bankAccountHolder: text(),
	bankName: text(),
	bic: text(),
	currency: text().default('EUR'),
	feeAmount: doublePrecision(),
	/**
	 * Until when the fee is to be paid; shown on the payment page and reminded of by mail. `null` for
	 * no deadline. Paying stays possible after it.
	 */
	paymentDeadline: timestamp({ precision: 3 }),
	iban: text(),
	postalApartment: text(),
	postalCity: text(),
	postalCountry: text(),
	postalName: text(),
	postalStreet: text(),
	postalZip: text(),
	unlockPayments: boolean().default(false).notNull(),
	unlockDocuments: boolean().default(false).notNull(),
	/**
	 * After how many days documents said to be in the post (`postalSentAt`) that have not arrived
	 * count as possibly lost.
	 */
	postalLostAfterDays: integer().default(14).notNull(),
	/**
	 * Until when the application documents are to be signed and a minor's guardian sheet is to
	 * arrive; shown on the documents page, the participants' status and the team's timeline. `null`
	 * for no deadline. Signing and sending stay possible after it.
	 */
	postalDeadline: timestamp({ precision: 3 }),
	/**
	 * The label of the button that signs an application document in the app ("Verbindlich
	 * unterschreiben"), as the team wrote it; `null` for the translated default
	 * (`signButtonLabelOf` in `#lib/documents/signButtonLabel`).
	 */
	signButtonLabel: text(),
	linkToPaperInbox: text(),
	certificateFileId: fileRef(),
	/**
	 * Where the generated parts go on the certificate's template, by document
	 * (`#lib/helpers/documentLayout.ts`); an element without one uses its default. Layouts of the
	 * paper forms stored before stay in it unread.
	 */
	documentLayouts: jsonb(),
	registrationDeadlineGracePeriodMinutes: integer().default(30).notNull(),
	isOpenPaperSubmission: boolean().default(false).notNull(),
	/**
	 * Which papers delegates may start, by the role their delegation holds
	 * (`#lib/helpers/paperTypes.ts`). Papers already written keep working when a type is switched
	 * off. Nations never write introduction papers.
	 */
	nsaIntroductionPapers: boolean().default(false).notNull(),
	nsaPositionPapers: boolean().default(true).notNull(),
	nsaWorkingPapers: boolean().default(false).notNull(),
	nationPositionPapers: boolean().default(true).notNull(),
	nationWorkingPapers: boolean().default(true).notNull(),
	emblemFileId: fileRef(),
	linkToServicesPage: text(),
	linkToTeamWiki: text(),
	logoFileId: fileRef(),
	showCalendar: boolean().default(false).notNull(),
	timezone: text().default('Europe/Berlin').notNull(),
	/** Whether participants see the roles they were assigned. The team always does. */
	assignmentReleased: boolean().default(false).notNull(),
	assignmentReleasedAt: timestamp({ precision: 3 }),
	/** Into how many bins (by the first letter of the nation) the nametag handout is split. */
	nametagBinCount: integer().default(3).notNull(),
	/**
	 * The students of one supervisor from one school who applied are a group; up to this many,
	 * the team decides on them together (all get a seat or none), and the assignment warns when a
	 * plan seats only some. A bigger group is treated like everyone else. Empty switches it off.
	 */
	maxCollectiveGroupSize: integer().default(16),
	/**
	 * How many people of one Auslandsschule (`school.isForeignSchool`) may be given a guaranteed
	 * seat (`assignmentReview.required`); the assignment warns beyond it. Empty means no limit.
	 */
	maxGuaranteedSeatsPerForeignSchool: integer().default(12),
	/**
	 * Which share (in percent) of all the conference's seats the Auslandsschulen together may be
	 * given as guaranteed seats; the assignment warns beyond it. Empty means no limit.
	 */
	maxForeignGuaranteedSeatsPercent: integer().default(20),
	/**
	 * The age range on the first conference day (`#lib/helpers/plausibilityRules`): participants
	 * from `participantMinAge` to `participantMaxAge`, supervisors from `supervisorMinAge`. Outside it the entry flows warn and the plausibility page lists people;
	 * nothing is refused. Empty switches that limit off.
	 */
	participantMinAge: integer().default(15),
	/**
	 * The age at which a person counts as of age on the first conference day; younger people are
	 * minors (their guardians sign, announcements for minors reach them). People without a
	 * birthday count as minors.
	 */
	ageOfMajority: integer().default(18).notNull(),
	participantMaxAge: integer().default(21),
	supervisorMinAge: integer().default(21),
	/**
	 * How many mails a sweep sends per second at most; a new conference starts at 30, which most
	 * mail services accept. Empty means as fast as it can.
	 */
	emailsPerSecond: integer().default(30),
	/**
	 * Whether the team may reach the conference through AI assistants (the MCP server,
	 * `src/api/mcp/`). Project management switches it on; off, no assistant sees anything of it.
	 */
	mcpEnabled: boolean().default(false).notNull(),
	/**
	 * Whether the people of the conference can write each other inside the app (`chat`). Off, the
	 * chats there are stay readable and nothing new is written.
	 */
	messagingEnabled: boolean().default(false).notNull(),
	/**
	 * Whether the groups of the committees and custom roles (`chat` `COMMITTEE`, `ROLE`) are open to
	 * the participants seated there, once their seat is released. The team in them writes any time.
	 */
	groupChatsEnabled: boolean().default(false).notNull(),
	/** The series the conference belongs to; shared guide pages reach it only with one. */
	seriesId: seriesRef(),
	/**
	 * Whether participants read the conference's guide (`docs/plans/guide.md`), once their roles are
	 * released too. The team always does. Off, the dashboard links `linkToPreparationGuide`.
	 */
	guidePublished: boolean().default(false).notNull(),
	/**
	 * Whether every QR code the app shows or prints for the conference is in the corporate design
	 * (round modules in DMUN's blue, rounded corner markers, the emblem where there is room) or a
	 * plain black one (`#lib/helpers/qrStyle`). The application documents' codes are always plain:
	 * printed at home and scanned back, black on white reads best.
	 */
	qrCorporateDesign: boolean().default(true).notNull()
});
