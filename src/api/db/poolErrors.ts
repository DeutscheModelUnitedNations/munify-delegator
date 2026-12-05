import { logger } from '#lib/logger';
import { isConnectionLost } from '#api/services/requestFailure';

/**
 * The pool re-emits an error of an idle connection (the database restarting, a proxy dropping the
 * socket) as its own `error` event, and an `error` event nobody listens to ends the process. The
 * pool drops the broken connection by itself and opens a new one on the next query.
 *
 * Every `logger.error` is a Sentry issue, and a restart cuts every idle connection at once (18 at
 * the same second once): the first lost connection is reported, the rest of the next `quietMs` are
 * warnings, and the next report says how many were quieted. Any other error is always reported.
 */
export function listenForPoolErrors({
	pool,
	quietMs = 5 * 60_000,
	now = Date.now
}: {
	pool: { on(event: 'error', listener: (error: Error) => void): unknown };
	quietMs?: number;
	now?: () => number;
}) {
	let reportedAt: number | undefined;
	let quieted = 0;

	pool.on('error', (error) => {
		if (!isConnectionLost(error)) {
			logger.error('An idle database connection failed', error);
			return;
		}
		const at = now();
		if (reportedAt !== undefined && at - reportedAt < quietMs) {
			quieted++;
			logger.warn('An idle database connection was lost', error);
			return;
		}
		logger.error('Idle database connections were lost', { err: error, quieted });
		reportedAt = at;
		quieted = 0;
	});
}
