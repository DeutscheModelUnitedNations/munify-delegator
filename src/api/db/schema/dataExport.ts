import { snakeCase, pgEnum, text, timestamp, index } from 'drizzle-orm/pg-core';
import { defaultIdAndTimestamps } from './helpers';
import { fileRef } from './storedFile';
import { user } from './users';

/** Exports of everything stored about a person, for a request under GDPR Art. 15. */

/**
 * Where an export stands: waiting to start, being built, ready to download, failed, or its
 * archive deleted after `expiresAt` (`file-cleanup`).
 */
export const personalDataExportStatus = pgEnum('personal_data_export_status', [
	'QUEUED',
	'RUNNING',
	'READY',
	'FAILED',
	'EXPIRED'
]);

/**
 * An export of a person's data (`#api/handlers/personalDataExport/`, `docs/architecture/data-export.md`):
 * a ZIP of their rows as JSON, their files and a readable PDF, built in the background and kept for
 * a few days. The row stays after the archive is gone, as the record that the request was answered.
 *
 * `subjectUserId` has no foreign key on purpose: the record outlives the account. No relations,
 * so it stays out of the GraphQL schema's generated types (as `scannerAccess`).
 */
export const personalDataExport = snakeCase.table(
	'personal_data_export',
	{
		...defaultIdAndTimestamps,
		/** Whose data it is. */
		subjectUserId: text().notNull(),
		/** The system admin who asked for it. */
		requestedById: text().references(() => user.id, { onDelete: 'set null', onUpdate: 'cascade' }),
		/** The language of its readable report. */
		locale: text().notNull(),
		status: personalDataExportStatus().default('QUEUED').notNull(),
		/** Why it failed, for the admin; never shown to the person. */
		error: text(),
		startedAt: timestamp({ precision: 3 }),
		finishedAt: timestamp({ precision: 3 }),
		/** From then on the archive is deleted (`file-cleanup`) and no longer handed out. */
		expiresAt: timestamp({ precision: 3 }),
		/** When a download link was last handed out. */
		downloadedAt: timestamp({ precision: 3 }),
		/** The ZIP, until it expires. */
		fileId: fileRef()
	},
	(table) => [
		index('personal_data_export_subject_user_id_created_at_idx').on(
			table.subjectUserId,
			table.createdAt
		)
	]
);
