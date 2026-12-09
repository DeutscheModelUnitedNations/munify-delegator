import {
	snakeCase,
	pgEnum,
	text,
	integer,
	boolean,
	jsonb,
	timestamp,
	index,
	uniqueIndex,
	check,
	type AnyPgColumn
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { defaultIdAndCreatedAt, defaultIdAndTimestamps } from './helpers';
import { conferenceRef } from './conference';
import { participantRef } from './participants';
import { postalScan } from './postal';
import { fileRef } from './storedFile';
import { user } from './users';
import { DOCUMENT_STEPS } from '#lib/documents/steps';

/**
 * Application documents signed in the app (`docs/plans/digital-documents.md`): a global set of
 * templates, copied into each conference as its documents, published in immutable versions that
 * people sign. Only a minor's guardians still sign on paper, on one generated sheet per person.
 */

export const documentKind = pgEnum('document_kind', ['SIGNED', 'REFERENCE']);
export const documentParticipation = pgEnum('document_participation', [
	'DELEGATE',
	'SINGLE',
	'SUPERVISOR'
]);
/** How a signature came about: in the app, or on paper recorded by the team. */
/** A fixed step of the participant's flow a document row stands for (`#lib/documents/steps`). */
export const documentStep = pgEnum('document_step', DOCUMENT_STEPS);
export const documentSignatureVia = pgEnum('document_signature_via', ['DIGITAL', 'PAPER']);
export const documentInvalidation = pgEnum('document_invalidation', [
	'NEW_VERSION',
	'DETAILS_CHANGED',
	'TEAM',
	/** The person reset their documents before their guardian sheet was downloaded. */
	'RESET'
]);
export const documentReview = pgEnum('document_review', ['PROBLEM']);
export const guardianReadingValue = pgEnum('guardian_reading_value', ['YES', 'NO', 'UNCLEAR']);
export const guardianReadingSource = pgEnum('guardian_reading_source', ['SCAN', 'MANUAL']);

const userSetNull = () =>
	text().references(() => user.id, { onDelete: 'set null', onUpdate: 'cascade' });

/** What a document is, shared by templates and conference documents. */
const documentSettings = {
	title: text().notNull(),
	kind: documentKind().notNull(),
	sortOrder: integer().notNull().default(0),
	/**
	 * A minor's guardians sign it too, on their document by post (signed documents only). The
	 * draft's setting; publishing copies it to the version (`needsGuardianSignature`).
	 */
	guardiansSign: boolean().notNull().default(false)
};

/** The global documents, edited by system admins and copied into new conferences. */
export const documentTemplate = snakeCase.table('document_template', {
	...defaultIdAndTimestamps,
	...documentSettings,
	/** A TipTap document (`#lib/documents/schema`). */
	content: jsonb().notNull(),
	updatedById: userSetNull()
});

/** A conference's document, holding its draft; people sign its published versions. */
export const conferenceDocument = snakeCase.table(
	'conference_document',
	{
		...defaultIdAndTimestamps,
		conferenceId: conferenceRef('cascade'),
		/** The template it was copied from, for "reset to template". */
		templateId: text().references(() => documentTemplate.id, {
			onDelete: 'set null',
			onUpdate: 'cascade'
		}),
		...documentSettings,
		// what publishing derives from the content (`publishedFacts`)
		/** Who signs it, by part: every part for a signed document, none for a reference. */
		audience: documentParticipation()
			.array()
			.notNull()
			.default(sql`'{}'`),
		/** Its published version is one a minor's guardians sign too, on their document. */
		needsGuardianSignature: boolean().notNull().default(false),
		/**
		 * The `participation:minor` keys its published version shows anything for
		 * (`contentFactKeys`), written on publishing so SQL decides whom it asks without reading the
		 * content; null: every combination.
		 */
		conditionFacts: text().array(),
		/** A fixed step of the flow: never removed, its text an intro above the step's own part. */
		step: documentStep(),
		/**
		 * Signed on paper only: it counts for the people it asks, but only the team records their
		 * signature (`recordPaperSignature`); nobody signs it in the app. The paper registration's
		 * record (`#api/db/seed-data/paperRecord`) is one.
		 */
		paperOnly: boolean().notNull().default(false),
		draftContent: jsonb().notNull(),
		draftUpdatedAt: timestamp({ precision: 3 })
			.default(sql`CURRENT_TIMESTAMP`)
			.notNull(),
		draftUpdatedById: userSetNull(),
		currentVersionId: text().references((): AnyPgColumn => conferenceDocumentVersion.id, {
			onDelete: 'set null',
			onUpdate: 'cascade'
		})
	},
	(table) => [
		index('conference_document_conference_id_idx').on(table.conferenceId, table.sortOrder),
		uniqueIndex('conference_document_step_key')
			.on(table.conferenceId, table.step)
			.where(sql`${table.step} is not null`)
	]
);

/** A published version: frozen text, never changed, the thing a signature names. */
export const conferenceDocumentVersion = snakeCase.table(
	'conference_document_version',
	{
		...defaultIdAndCreatedAt,
		documentId: text()
			.notNull()
			.references((): AnyPgColumn => conferenceDocument.id, {
				onDelete: 'restrict',
				onUpdate: 'cascade'
			}),
		number: integer().notNull(),
		title: text().notNull(),
		content: jsonb().notNull(),
		/** `versionHash` of the content and the pinned reference versions. */
		hash: text().notNull(),
		/** Publishing it made every earlier signature of the document invalid. */
		requiresResign: boolean().notNull(),
		/** A minor's guardians sign this version too (`guardiansSign` when it was published). */
		needsGuardianSignature: boolean().notNull().default(false),
		/** The reference documents' versions its links named when it was published. */
		referencedVersionIds: text()
			.array()
			.notNull()
			.default(sql`'{}'`),
		publishedById: userSetNull()
	},
	(table) => [
		uniqueIndex('conference_document_version_number_key').on(table.documentId, table.number)
	]
);

/** Answers saved while filling in a document, until it is signed. */
export const documentProgress = snakeCase.table(
	'document_progress',
	{
		...defaultIdAndTimestamps,
		participantId: participantRef('cascade'),
		documentId: text()
			.notNull()
			.references(() => conferenceDocument.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		versionId: text()
			.notNull()
			.references(() => conferenceDocumentVersion.id, {
				onDelete: 'cascade',
				onUpdate: 'cascade'
			}),
		answers: jsonb().notNull()
	},
	(table) => [
		uniqueIndex('document_progress_participant_document_key').on(
			table.participantId,
			table.documentId
		)
	]
);

/** Why a kiosk session ended (`docs/architecture/documents.md`, "Kiosk mode"). */
export const kioskEndReason = pgEnum('kiosk_end_reason', [
	/** The person reached the end of the flow and handed the device back. */
	'DONE',
	/** A team member ended it, on the device (with the PIN) or from the user card. */
	'STAFF',
	/** Nobody used the device for a while. */
	'IDLE',
	/** A newer session for the same person replaced it. */
	'REPLACED',
	/** The link to open it was not opened in time. */
	'EXPIRED'
]);

/**
 * A device handed to a person by participant care to finish their documents on it (kiosk mode).
 * The device keeps a cookie with the session's token (`kioskToken.ts`, derived from the id, never
 * stored); while it is valid, requests from that device act as the person, limited to their
 * documents. One open session per person.
 */
export const kioskSession = snakeCase.table(
	'kiosk_session',
	{
		...defaultIdAndTimestamps,
		participantId: participantRef('cascade'),
		/** The team member who started it. */
		startedById: userSetNull(),
		/** scrypt hash of the PIN that lets a team member leave kiosk mode on their own device. */
		pinHash: text(),
		/** Wrong PINs entered in a row; too many end the session for good. */
		pinAttempts: integer().notNull().default(0),
		/** Until when the link opening it on a device works; once opened (`claimedAt`) it never does again. */
		claimExpiresAt: timestamp({ precision: 3 }).notNull(),
		claimedAt: timestamp({ precision: 3 }),
		/** The device's last sign of life, for the idle timeout. */
		lastSeenAt: timestamp({ precision: 3 }),
		endedAt: timestamp({ precision: 3 }),
		endedReason: kioskEndReason(),
		endedById: userSetNull()
	},
	(table) => [
		uniqueIndex('kiosk_session_open_key')
			.on(table.participantId)
			.where(sql`${table.endedAt} is null`)
	]
);

/** A person's signature of one version, with what proves it. */
export const documentSignature = snakeCase.table(
	'document_signature',
	{
		...defaultIdAndTimestamps,
		participantId: participantRef('restrict'),
		/** Copied from the version, so "one valid signature per document" is an index. */
		documentId: text()
			.notNull()
			.references(() => conferenceDocument.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
		versionId: text()
			.notNull()
			.references(() => conferenceDocumentVersion.id, {
				onDelete: 'restrict',
				onUpdate: 'cascade'
			}),
		via: documentSignatureVia().notNull(),
		answers: jsonb().notNull(),
		/** The full name typed when signing; null for paper and migrated signatures. */
		signerName: text(),
		/** The drawn signature (SVG); null when typed only, on paper or migrated. */
		signatureFileId: fileRef(),
		signedAt: timestamp({ precision: 3 }).notNull(),
		ip: text(),
		userAgent: text(),
		/** `DetailsSnapshot`: what the placeholders printed and whether the person was a minor. */
		detailsSnapshot: jsonb().notNull(),
		pdfFileId: fileRef(),
		/** The team member who recorded a paper or migrated signature. */
		recordedById: userSetNull(),
		invalidatedAt: timestamp({ precision: 3 }),
		invalidatedReason: documentInvalidation(),
		invalidatedById: userSetNull(),
		/** The kiosk session it was signed in, on a device of the team; null on the person's own. */
		kioskSessionId: text().references(() => kioskSession.id, {
			onDelete: 'set null',
			onUpdate: 'cascade'
		})
	},
	(table) => [
		uniqueIndex('document_signature_valid_key')
			.on(table.participantId, table.documentId)
			.where(sql`${table.invalidatedAt} is null`),
		index('document_signature_document_id_idx').on(table.documentId),
		check(
			'document_signature_digital_signer',
			sql`${table.via} <> 'DIGITAL' or ${table.signerName} is not null`
		),
		check(
			'document_signature_invalidation',
			sql`(${table.invalidatedAt} is null) = (${table.invalidatedReason} is null)`
		)
	]
);

/** The scans a paper signature was recorded from. */
export const documentSignatureScan = snakeCase.table(
	'document_signature_scan',
	{
		...defaultIdAndCreatedAt,
		signatureId: text()
			.notNull()
			.references(() => documentSignature.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		scanId: text()
			.notNull()
			.references(() => postalScan.id, { onDelete: 'restrict', onUpdate: 'cascade' })
	},
	(table) => [
		uniqueIndex('document_signature_scan_key').on(table.signatureId, table.scanId),
		index('document_signature_scan_scan_id_idx').on(table.scanId)
	]
);

/** A change the team made to signed answers (a withdrawn media consent, …). */
export const documentSignatureChange = snakeCase.table(
	'document_signature_change',
	{
		...defaultIdAndCreatedAt,
		signatureId: text()
			.notNull()
			.references(() => documentSignature.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		fieldId: text().notNull(),
		before: jsonb(),
		after: jsonb(),
		reason: text().notNull(),
		changedById: userSetNull()
	},
	(table) => [index('document_signature_change_signature_id_idx').on(table.signatureId)]
);

/** The one paper a minor's guardians sign, covering every document that asks for them. */
export const guardianSheet = snakeCase.table(
	'guardian_sheet',
	{
		...defaultIdAndCreatedAt,
		participantId: participantRef('restrict'),
		guardianNames: text().array().notNull(),
		/** A newer sheet replaced it: its codes complete nothing any more. */
		supersededAt: timestamp({ precision: 3 }),
		/**
		 * When the person first downloaded it themselves: from then on their answers are fixed, and
		 * resetting their documents is refused.
		 */
		downloadedAt: timestamp({ precision: 3 })
	},
	(table) => [
		uniqueIndex('guardian_sheet_current_key')
			.on(table.participantId)
			.where(sql`${table.supersededAt} is null`),
		check('guardian_sheet_guardian_count', sql`cardinality(${table.guardianNames}) between 1 and 2`)
	]
);

/** The signatures a guardian sheet stands for. */
export const guardianSheetSignature = snakeCase.table(
	'guardian_sheet_signature',
	{
		...defaultIdAndCreatedAt,
		sheetId: text()
			.notNull()
			.references(() => guardianSheet.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		signatureId: text()
			.notNull()
			.references(() => documentSignature.id, { onDelete: 'cascade', onUpdate: 'cascade' })
	},
	(table) => [
		uniqueIndex('guardian_sheet_signature_key').on(table.sheetId, table.signatureId),
		index('guardian_sheet_signature_signature_id_idx').on(table.signatureId)
	]
);

/** What was read of one guardian's lines for one document on a sheet. */
export const guardianSheetReading = snakeCase.table(
	'guardian_sheet_reading',
	{
		...defaultIdAndTimestamps,
		sheetId: text()
			.notNull()
			.references(() => guardianSheet.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		documentId: text()
			.notNull()
			.references(() => conferenceDocument.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		/** 0 or 1: the guardian's place on the sheet. */
		guardianIndex: integer().notNull(),
		signed: guardianReadingValue().notNull(),
		placeDate: guardianReadingValue().notNull(),
		source: guardianReadingSource().notNull(),
		scanId: text().references(() => postalScan.id, { onDelete: 'set null', onUpdate: 'cascade' }),
		readById: userSetNull()
	},
	(table) => [
		uniqueIndex('guardian_sheet_reading_key').on(
			table.sheetId,
			table.documentId,
			table.guardianIndex
		),
		check('guardian_sheet_reading_guardian_index', sql`${table.guardianIndex} in (0, 1)`)
	]
);

/** The team's word on a person's document where nothing can be derived. */
export const participantDocumentReview = snakeCase.table(
	'participant_document_review',
	{
		...defaultIdAndTimestamps,
		participantId: participantRef('cascade'),
		documentId: text()
			.notNull()
			.references(() => conferenceDocument.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		review: documentReview().notNull(),
		reviewedById: userSetNull()
	},
	(table) => [
		uniqueIndex('participant_document_review_key').on(table.participantId, table.documentId)
	]
);
