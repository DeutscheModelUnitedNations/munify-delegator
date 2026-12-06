import { CombinedError } from '@urql/core';
import { isMaskedApiError } from '#lib/api/maskedApiError';

/**
 * What browsers throw at a fetch that was cancelled or never reached the server. Safari says
 * "Load failed" / "Fetch is aborted" (newer versions add the host: "Load failed
 * (delegator.munify.cloud)"), Chrome "Failed to fetch", Firefox "NetworkError when attempting to
 * fetch resource.".
 */
const FAILED_FETCH =
	/^(Load failed|Failed to fetch|NetworkError when attempting to fetch resource\.?)( \(.+\))?$/;

/**
 * Whether an error is a fetch the browser cancelled or could not send. Not a fault of the app: urql
 * aborts a live query's request when the page that held it goes away (`makeFetchSource`), and its
 * stream's pending read rejects inside urql, where nothing catches it - hundreds of unhandled
 * rejections from Safari. A failed request the app asked for still reaches Bugsink, as the
 * `CombinedError` urql answers with.
 */
export function isFailedFetch(error: unknown) {
	// a `DOMException`, which is not an `Error` everywhere, nor always from this realm
	if (
		typeof error === 'object' &&
		error !== null &&
		(error as { name?: unknown }).name === 'AbortError'
	)
		return true;
	return error instanceof TypeError && FAILED_FETCH.test(error.message);
}

/** What the proxy answers while the app restarts (a release) or it cannot reach the app. */
const GATEWAY_STATUSES = new Set([502, 503, 504]);

/**
 * Whether the request never reached a running app: a fetch the browser could not send, or urql's
 * answer to one or to the proxy's gateway error. Other error statuses and bodies that are not
 * JSON are the app's and still reported.
 */
function isConnectionError(error: unknown) {
	if (isFailedFetch(error)) return true;
	if (!(error instanceof CombinedError) || !error.networkError) return false;
	return isFailedFetch(error.networkError) || GATEWAY_STATUSES.has(error.response?.status);
}

/**
 * Sentry's `beforeSend`: drops requests that never reached a running app (`isConnectionError`)
 * and answers carrying only resolver errors the API masked and reported itself
 * (`isMaskedApiError`).
 */
export function dropFailedFetches<Event>(event: Event, hint: { originalException?: unknown }) {
	const error = hint.originalException;
	return isConnectionError(error) || isMaskedApiError(error) ? null : event;
}

/**
 * What a tab still running the build from before a release runs into: chunks and stylesheets that
 * the release removed, and API fields it changed.
 */
const STALE_BUILD =
	/Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module|Unable to preload CSS|Cannot query field/;

/** Whether an error looks like a tab on an outdated build (`STALE_BUILD`). */
export function isStaleBuildError(error: unknown) {
	const message =
		typeof error === 'object' && error !== null && 'message' in error ? error.message : undefined;
	return typeof message === 'string' && STALE_BUILD.test(message);
}

/**
 * The client's `handleError`: reports what is the app's fault and only logs the rest.
 *
 * - A failed connection is the visitor's: a warning.
 * - An answer with only resolver errors the API masked: a warning, the API reported them with
 *   their cause (`isMaskedApiError`).
 * - A tab on the build from before a release, once a newer version is out (`newVersionOut`, which
 *   also sets `updated.current`): a warning, and the next navigation loads the new build
 *   (`+layout.svelte`). Without a newer version it is a real error.
 * - Everything else goes to `report` (Sentry's handler).
 *
 * SvelteKit sends every failed page here too, before `PageBoundary` gets a stand-in error, so this
 * is the one place that reports a page.
 */
export function clientErrorHandler<Input extends { error: unknown }, Result>({
	report,
	newVersionOut,
	warn
}: {
	report: (input: Input) => Result;
	newVersionOut: () => Promise<boolean>;
	warn: (message: string, error: unknown) => void;
}) {
	return async (input: Input): Promise<Awaited<Result> | undefined> => {
		if (isConnectionError(input.error)) {
			warn('A request could not reach the server', input.error);
			return undefined;
		}
		if (isMaskedApiError(input.error)) {
			warn('A resolver failed, the API reported it', input.error);
			return undefined;
		}
		if (isStaleBuildError(input.error) && (await newVersionOut())) {
			warn('A tab runs the build from before the latest release', input.error);
			return undefined;
		}
		return await report(input);
	};
}
