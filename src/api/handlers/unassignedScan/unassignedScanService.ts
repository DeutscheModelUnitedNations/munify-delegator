import { and, asc, count, desc, eq, gt, inArray, sql } from 'drizzle-orm';
import { db, schema, type Transaction } from '#api/db/db';
import { unassignedScanPubsub } from '#api/pubsub';
import { downloadUrl } from '#api/handlers/storedFile/storedFileService';
import { UNASSIGNED_SCAN_DAYS } from '#lib/paperScan/limits';

/**
 * The pages a person's scanners delivered that came to nobody (`unassignedScan`), kept for them to see
 * what went wrong. The queue puts them here as it takes the pages in; the `file-cleanup` job removes them
 * after `UNASSIGNED_SCAN_DAYS`.
 */

const queue = schema.unassignedScan;
const file = schema.storedFile;
const conference = schema.conference;

/** No more are listed at once: a stack that went wrong as a whole helps nobody page by page. */
const MAX_LISTED = 500;

const DAY_MS = 24 * 60 * 60_000;

/** When a page waiting since `createdAt` is removed. */
const unassignedScanExpiry = (createdAt: Date) =>
	new Date(+createdAt + UNASSIGNED_SCAN_DAYS * DAY_MS);

/**
 * Puts a delivered page into its owner's queue, in the transaction that marks it taken in; a page put
 * there before stays as it is.
 */
export async function queueUnassignedPage({
	tx,
	page
}: {
	tx: Transaction;
	page: typeof queue.$inferInsert;
}) {
	const queued = await tx
		.insert(queue)
		.values(page)
		.onConflictDoNothing({ target: queue.fileId })
		.returning({ id: queue.id });
	if (queued.length > 0) unassignedScanPubsub.created();
}

/** Still in the queue: the job removing the expired ones runs once a day. */
const waitingOf = (userId: string) =>
	and(
		eq(queue.userId, userId),
		gt(queue.createdAt, sql`now() - make_interval(days => ${UNASSIGNED_SCAN_DAYS})`)
	);

/** Somebody's queue, the latest delivery first and its pages in order, with how many there are in all. */
export async function unassignedScansOf(userId: string) {
	const [rows, [counted]] = await Promise.all([
		db
			.select({
				id: queue.id,
				createdAt: queue.createdAt,
				scanner: queue.accessName,
				fileName: queue.fileName,
				page: queue.page,
				reason: queue.reason,
				conferenceTitle: conference.title,
				file: {
					key: file.key,
					fileName: file.fileName,
					purpose: file.purpose,
					mimeType: file.mimeType,
					size: file.size
				}
			})
			.from(queue)
			.innerJoin(file, eq(file.id, queue.fileId))
			.leftJoin(conference, eq(conference.id, queue.conferenceId))
			.where(waitingOf(userId))
			.orderBy(desc(queue.createdAt), asc(queue.fileName), asc(queue.page))
			.limit(MAX_LISTED),
		db.select({ total: count() }).from(queue).where(waitingOf(userId))
	]);
	const scans = await Promise.all(
		rows.map(async ({ file: { key, fileName, purpose, mimeType, size }, ...row }) => ({
			...row,
			expiresAt: unassignedScanExpiry(row.createdAt),
			mimeType,
			size,
			url: await downloadUrl({ key, fileName, purpose })
		}))
	);
	return { total: counted?.total ?? 0, scans };
}

/** Removes pages from a person's queue: those named, or all of them. Answers how many went. */
export async function dismissUnassignedScans({
	userId,
	ids
}: {
	userId: string;
	ids?: readonly string[];
}) {
	const removed = await db
		.delete(queue)
		.where(and(eq(queue.userId, userId), ids ? inArray(queue.id, [...ids]) : undefined))
		.returning({ id: queue.id });
	if (removed.length > 0) unassignedScanPubsub.removed();
	return removed.length;
}
