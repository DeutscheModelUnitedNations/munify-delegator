import { db } from '#api/db/db';
import { isShuttingDown } from '#api/services/shutdown';
import { logger } from '#lib/logger';
import { convertAllConferences } from './documentConversion';

/**
 * Converts every conference not converted yet when the server starts (`convertAllConferences`), so
 * no conference is left without a participant flow after a deploy. One instance at a time: the
 * others wait for the lock and then find nothing left. In the background; starting does not wait.
 */

/** pg advisory lock key for the conversion, any constant no other lock uses. */
const CONVERSION_LOCK_KEY = 4_812_773;

let started = false;

export function startDocumentConversion() {
	if (started) return;
	started = true;
	void convertUnderLock().catch((error) => {
		// closing the pool at shutdown fails whatever the conversion was waiting for
		if (!isShuttingDown()) logger.error('Converting conferences to documents failed', error);
	});
}

async function convertUnderLock() {
	// a string under `drizzle.mock()`, which only `vite build` uses
	if (typeof db.$client === 'string') return;
	const connection = await db.$client.connect();
	try {
		await connection.query('select pg_advisory_lock($1)', [CONVERSION_LOCK_KEY]);
		try {
			const converted = await convertAllConferences();
			if (converted > 0) logger.info('Converted conferences to documents', { converted });
		} finally {
			await connection.query('select pg_advisory_unlock($1)', [CONVERSION_LOCK_KEY]);
		}
	} finally {
		connection.release();
	}
}
