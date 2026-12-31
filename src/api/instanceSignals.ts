import { redisClient } from './services/redisClient';
import { createSignals } from './signals';

/** What happened to a table's rows. */
export type TableAction = 'created' | 'updated' | 'removed';

/** The app's own connections for sharing what happens between its instances (`REDIS_URL`). */
export const publisher = redisClient();
export const subscriber = redisClient();

/**
 * Signals from one process to all of them, within this process without Redis.
 *
 * - `linkSyncRequested` asks whichever instance runs the CHASE link worker to read everything again
 *   (`requestLinkSync`)
 * - `tableChanged` keeps the app's own live fields current (`liveQueryField`)
 * - `writtenOutside` hands rumble a change by a process that runs no API, the jobs (`pubsub.ts`)
 */
export const instanceSignals = createSignals<{
	linkSyncRequested: { at: string };
	tableChanged: { table: string; action: TableAction; ids?: readonly string[] };
	writtenOutside: { table: string; ids?: readonly string[] };
}>({ publisher, subscriber, channel: 'delegator_signals' });
