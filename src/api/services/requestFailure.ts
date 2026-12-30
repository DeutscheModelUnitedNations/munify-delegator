import { DrizzleQueryError } from 'drizzle-orm';
import { logger } from '#lib/logger';
import { isMaskedApiError } from '#lib/api/maskedApiError';

/**
 * Why a connection to Postgres failed or was cut: the server is down or restarting, or its host
 * cannot be found or reached (Node's socket errors, Postgres' `admin_shutdown`, `crash_shutdown`
 * and `cannot_connect_now`).
 */
const UNREACHABLE_CODES = new Set([
	'ECONNREFUSED',
	'ECONNRESET',
	'ENOTFOUND',
	'EAI_AGAIN',
	'ETIMEDOUT',
	'EHOSTUNREACH',
	'57P01',
	'57P02',
	'57P03'
]);

function codeOf(error: unknown) {
	if (typeof error !== 'object' || error === null || !('code' in error)) return undefined;
	return typeof error.code === 'string' ? error.code : undefined;
}

/** What `error` was caused by: its `cause`, or the errors of an `AggregateError` (dual-stack hosts). */
function causesOf(error: unknown): unknown[] {
	if (error instanceof AggregateError) return error.errors;
	return error instanceof Error && error.cause !== undefined ? [error.cause] : [];
}

/**
 * What pg rejects pending queries with when the server ends the connection under them (a restart):
 * a plain error without a code (`pg/lib/client.js`).
 */
const CONNECTION_ENDED = /^Connection terminated( unexpectedly)?$/;

/**
 * Whether a connection error itself (not a query's) says Postgres went away or cannot be reached:
 * an unreachable code, pg's uncoded "Connection terminated", or a cause of either.
 */
export function isConnectionLost(error: unknown, depth = 0): boolean {
	if (depth > 5) return false;
	const code = codeOf(error);
	if (code && UNREACHABLE_CODES.has(code)) return true;
	if (!code && error instanceof Error && CONNECTION_ENDED.test(error.message)) return true;
	return causesOf(error).some((cause) => isConnectionLost(cause, depth + 1));
}

/** Whether a database query failed because Postgres could not be reached, not because of the query. */
export function isDatabaseUnreachable(error: unknown, depth = 0): boolean {
	if (depth > 5) return false;
	if (error instanceof DrizzleQueryError) return isConnectionLost(error.cause);
	return causesOf(error).some((cause) => isDatabaseUnreachable(cause, depth + 1));
}

/**
 * A window in which a database outage is reported once: answers how many failures it quieted
 * since the last report when this one is to be reported, `undefined` while it is quiet.
 */
function createOutageWindow({ quietMs, now }: { quietMs: number; now: () => number }) {
	let reportedAt: number | undefined;
	let quieted = 0;
	return () => {
		const at = now();
		if (reportedAt !== undefined && at - reportedAt < quietMs) {
			quieted++;
			return undefined;
		}
		const before = quieted;
		reportedAt = at;
		quieted = 0;
		return before;
	};
}

/**
 * Logs an error the app's own code threw while answering a request (`handleError` in
 * `hooks.server.ts`). Every `logger.error` is a Sentry issue, which is right for a bug, but while
 * Postgres is gone every request fails the same way (236 issues in 45 minutes once): the first
 * such failure is reported, the rest of the next `quietMs` are warnings, and the next report says
 * how many were quieted. A render that failed only on resolver errors the API masked is a warning
 * too: the API reported each when it masked it (`reportingMaskError`).
 */
export function createRequestFailureLog({
	quietMs = 5 * 60_000,
	now = Date.now
}: { quietMs?: number; now?: () => number } = {}) {
	const outage = createOutageWindow({ quietMs, now });

	return function requestFailed({
		error,
		method,
		route
	}: {
		error: unknown;
		method: string;
		route: string | undefined;
	}) {
		if (isMaskedApiError(error)) {
			logger.warn('Request failed on a resolver error the API reported', { method, route });
			return;
		}
		if (!isDatabaseUnreachable(error)) {
			logger.error('Request failed', { err: error, method, route });
			return;
		}
		const quieted = outage();
		if (quieted === undefined) {
			logger.warn('Request failed, the database cannot be reached', { method, route });
			return;
		}
		logger.error('The database cannot be reached', { err: error, method, route, quieted });
	};
}

/**
 * Logs a resolver error the API masks (`onError` in `#api/rumble`): rumble answers it as "Unexpected
 * error." and logs it only to `graphqlLogger`, which is kept out of Sentry, so this is where its
 * cause and the field it failed in are reported. A database outage is reported once per
 * `quietMs`, as in `createRequestFailureLog`.
 */
export function createResolverFailureLog({
	quietMs = 5 * 60_000,
	now = Date.now
}: { quietMs?: number; now?: () => number } = {}) {
	const outage = createOutageWindow({ quietMs, now });

	return function resolverFailed({ error, path }: { error: unknown; path: string | undefined }) {
		if (!isDatabaseUnreachable(error)) {
			logger.error('A resolver failed', { err: error, path });
			return;
		}
		const quieted = outage();
		if (quieted === undefined) {
			logger.warn('A resolver failed, the database cannot be reached', { path });
			return;
		}
		logger.error('The database cannot be reached', { err: error, path, quieted });
	};
}

type RequestFailed = ReturnType<typeof createRequestFailureLog>;

/** What `createDatabaseOutageHandle` reads of SvelteKit's `RequestEvent`. */
type OutageEvent = { request: Request; route: { id: string | null } };

/**
 * A handle for right behind `sentryHandle`: answers a request that failed because Postgres cannot
 * be reached with 503 and reports it through `requestFailed`, once per outage. Without it such an
 * error (`impersonationHandle` loading the target while Postgres restarts, #671, #702) leaves the
 * chain through `sentryHandle`, which reports every one: Sentry marks the error as captured, so
 * `handleError`'s throttled report of the same object is skipped. Every other error goes on as
 * before. The proxy and the browser (`isConnectionError`) take a 503 for a server not reachable.
 */
export function createDatabaseOutageHandle(requestFailed: RequestFailed) {
	return async <Event extends OutageEvent>({
		event,
		resolve
	}: {
		event: Event;
		resolve: (event: Event) => Response | Promise<Response>;
	}) => {
		try {
			return await resolve(event);
		} catch (error) {
			if (!isDatabaseUnreachable(error)) throw error;
			requestFailed({ error, method: event.request.method, route: event.route.id ?? undefined });
			return new Response('Service Unavailable', {
				status: 503,
				headers: { 'content-type': 'text/plain; charset=utf-8', 'retry-after': '30' }
			});
		}
	};
}
