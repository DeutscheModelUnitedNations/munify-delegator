import { and, asc, eq, gt, inArray, lt, lte, notExists, sql, type SQL } from 'drizzle-orm';
import { createStorage, type Storage } from '#api/handlers/storedFile/storageClient';
import { storageConfig } from './config';
import { db, schema } from './db';
import { DEFAULT_GRACE_HOURS, fileReferenceColumns, orphanedObjectKeys } from './fileReferences';
import { logger } from '#lib/logger';
import { UNASSIGNED_SCAN_DAYS } from '#lib/paperScan/limits';

/** Files per page. */
const BATCH = 500;

const file = schema.storedFile;

/**
 * Deletes the files nothing points at any more, older than `graceHours`: uploads never claimed,
 * files replaced by a new upload, and the files of deleted rows. Before, the archives of personal
 * data exports whose time is up are let go of, and the pages that waited in a scanner owner's queue
 * for `UNASSIGNED_SCAN_DAYS`, so their files go with them. Then the bucket is swept for objects
 * without a row.
 *
 * With `dryRun` it only counts. Returns the number of expired exports, expired queued pages, files and
 * orphaned objects removed.
 */
export async function runFileCleanup(
	options: { graceHours?: number; dryRun?: boolean; now?: Date } = {}
): Promise<{ expiredExports: number; expiredScans: number; files: number; orphans: number }> {
	const { graceHours = DEFAULT_GRACE_HOURS, dryRun = false, now = new Date() } = options;
	const cutoff = new Date(now.getTime() - graceHours * 60 * 60 * 1000);
	const storage = createStorage(storageConfig());
	const expiredExports = await expireDataExports({ now, dryRun });
	const expiredScans = await expireUnassignedScans({ now, dryRun });
	const unused = unusedSince(cutoff);

	const files = dryRun ? await db.$count(file, unused) : await deleteFiles({ storage, unused });
	const orphans = await orphanedObjects({ storage, cutoff });
	if (!dryRun) await storage.delete(orphans);

	logger.info(dryRun ? 'Would delete unused files (dry run)' : 'Deleted unused files', {
		expiredExports,
		expiredScans,
		files,
		orphans: orphans.length
	});
	return { expiredExports, expiredScans, files, orphans: orphans.length };
}

const unassignedScan = schema.unassignedScan;

/**
 * Removes the pages that waited in a scanner owner's queue for `UNASSIGNED_SCAN_DAYS`: their files,
 * which nothing points at any more then, are deleted with the other unused files. With `dryRun` it
 * only counts them.
 */
async function expireUnassignedScans({ now, dryRun }: { now: Date; dryRun: boolean }) {
	const due = lte(
		unassignedScan.createdAt,
		new Date(now.getTime() - UNASSIGNED_SCAN_DAYS * 24 * 60 * 60 * 1000)
	);
	if (dryRun) return db.$count(unassignedScan, due);
	const expired = await db.delete(unassignedScan).where(due).returning({ id: unassignedScan.id });
	return expired.length;
}

const dataExport = schema.personalDataExport;

/**
 * Lets go of the archives of personal data exports (GDPR Art. 15) whose download time is up: the
 * row stays, as the record that the request was answered, and reads `EXPIRED`; its file, which
 * nothing points at any more, is deleted with the other unused files (the app no longer hands it
 * out from `expiresAt` on anyway). With `dryRun` it only counts them.
 */
async function expireDataExports({ now, dryRun }: { now: Date; dryRun: boolean }) {
	const due = and(eq(dataExport.status, 'READY'), lte(dataExport.expiresAt, now));
	if (dryRun) return db.$count(dataExport, due);
	const expired = await db
		.update(dataExport)
		.set({ status: 'EXPIRED', fileId: null })
		.where(due)
		.returning({ id: dataExport.id });
	return expired.length;
}

/**
 * Files created before `cutoff` that no column points at. The condition refers to `stored_file`
 * by its table name, so it only fits the core query builder: the relational API (`db.query`)
 * aliases the table (`"d0"`), and Postgres rejects the name then.
 */
function unusedSince(cutoff: Date) {
	return and(
		lt(file.createdAt, cutoff),
		...fileReferenceColumns({ tables: schema, storedFile: file }).map(({ table, column }) =>
			notExists(
				db
					.select({ one: sql`1` })
					.from(table)
					.where(eq(column, file.id))
			)
		)
	);
}

/**
 * Collects the unused files a page at a time, in id order: each page's objects are deleted from
 * the bucket, and only once that succeeded their rows. A failed bucket delete rolls the page back
 * and stops the job, so the rows stay for the next run; a run stopping between the two leaves rows
 * without objects, which the next run collects again (a missing object counts as deleted).
 *
 * The page's rows are locked before their objects go: a mutation storing one of them waits for
 * the lock (its foreign key check) and fails once the row is gone, instead of keeping a file
 * whose bytes were deleted. Whether they are still unused is asked again after locking, which
 * catches a reference that landed between the page's query and the lock.
 */
async function deleteFiles({ storage, unused }: { storage: Storage; unused: SQL | undefined }) {
	let deleted = 0;
	let after: string | undefined;
	for (;;) {
		const page = await db.transaction(async (tx) => {
			const locked = await tx
				.select({ id: file.id })
				.from(file)
				.where(and(unused, after === undefined ? undefined : gt(file.id, after)))
				.orderBy(asc(file.id))
				.limit(BATCH)
				.for('update');
			if (locked.length === 0) return undefined;
			const ids = locked.map((row) => row.id);

			const garbage = await tx
				.select({ id: file.id, key: file.key })
				.from(file)
				.where(and(inArray(file.id, ids), unused));
			await storage.delete(garbage.map((row) => row.key));
			if (garbage.length > 0) {
				await tx.delete(file).where(
					inArray(
						file.id,
						garbage.map((row) => row.id)
					)
				);
			}
			return { last: ids[ids.length - 1], deleted: garbage.length };
		});
		if (!page) return deleted;
		deleted += page.deleted;
		after = page.last;
	}
}

/** Objects in the bucket nothing knows, older than `cutoff`. */
async function orphanedObjects({ storage, cutoff }: { storage: Storage; cutoff: Date }) {
	const [files, deliveries] = await Promise.all([
		db.select({ key: file.key }).from(file),
		// what scanners delivered is stored on its own until it was split into pages
		db.select({ key: schema.scanDelivery.key }).from(schema.scanDelivery)
	]);
	const knownKeys = new Set([...files, ...deliveries].map((row) => row.key));
	return orphanedObjectKeys({ objects: await storage.list(), knownKeys, cutoff });
}
