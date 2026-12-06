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
 * The chunk or stylesheet a failed import names: Chrome and Firefox name the module ("Failed to
 * fetch dynamically imported module: https://…/nodes/4.js"), SvelteKit the stylesheet ("Unable to
 * preload CSS for /_app/…css"). Safari's "Importing a module script failed." names nothing.
 */
export function assetUrlOf(error: unknown) {
	const message =
		typeof error === 'object' && error !== null && 'message' in error ? error.message : undefined;
	if (typeof message !== 'string') return undefined;
	return /(?:https?:\/\/[^\s'"]+|\/_app\/[^\s'"]+)\.(?:js|css)\b/.exec(message)?.[0];
}

/** What a request for the asset a failed import named answers now. */
export type AssetState = 'there' | 'missing' | 'unreachable';

/** How long `probeAsset` waits: `handleError` awaits it before SvelteKit shows the error page. */
const PROBE_TIMEOUT_MS = 3000;

/**
 * Asks the app whether one of its assets is there, past any cache; other hosts are not asked. A
 * request that does not settle within `PROBE_TIMEOUT_MS` counts as unreachable.
 */
export async function probeAsset(url: string): Promise<AssetState> {
	const target = new URL(url, location.href);
	if (target.origin !== location.origin) return 'missing';
	try {
		const response = await fetch(target, {
			method: 'HEAD',
			cache: 'no-store',
			signal: AbortSignal.timeout(PROBE_TIMEOUT_MS)
		});
		return response.ok ? 'there' : 'missing';
	} catch {
		return 'unreachable';
	}
}

/** What the filters need to tell a tab on an old build from a broken one. */
type StaleBuildChecks = {
	/** Whether SvelteKit sees a newer release (`updated.check()`, which sets `updated.current`). */
	newVersionOut: () => Promise<boolean>;
	probe: (url: string) => Promise<AssetState>;
};

/**
 * Why an error that looks like a tab on an outdated build (`isStaleBuildError`) is not the app's
 * fault, or `undefined` when it may be:
 *
 * - a newer release is out: the tab runs the old build, the next navigation loads the new one
 *   (`+layout.svelte`);
 * - the asset the import named cannot be reached: the connection failed;
 * - the asset is there now: the import failed on the way (a dropped connection, or a rolling
 *   update answering from an instance without it), and the page's retry loads it.
 *
 * An asset of the current build that the server does not have, or a failure that names none, is
 * still reported.
 */
async function staleBuildExcuse({
	error,
	newVersionOut,
	probe
}: StaleBuildChecks & { error: unknown }) {
	if (!isStaleBuildError(error)) return undefined;
	if (await newVersionOut()) return 'A tab runs the build from before the latest release';
	const url = assetUrlOf(error);
	if (!url) return undefined;
	const state = await probe(url);
	if (state === 'unreachable') return 'A request could not reach the server';
	if (state === 'there') return 'An asset failed to load but is there now';
	return undefined;
}

/**
 * Sentry's `beforeSend`, for what reaches Sentry outside `handleError`: unhandled rejections (a
 * lazily imported component or tour whose import nobody catches, urql's aborted streams) and
 * `logger.error`. Drops requests that never reached a running app (`isConnectionError`), answers
 * carrying only resolver errors the API masked and reported itself (`isMaskedApiError`), and
 * imports `staleBuildExcuse` explains, with a warning for the latter.
 */
export function clientNoiseFilter({
	newVersionOut,
	probe,
	warn
}: StaleBuildChecks & { warn: (message: string, error: unknown) => void }) {
	return async <Event>(event: Event, hint: { originalException?: unknown }) => {
		const error = hint.originalException;
		if (isConnectionError(error) || isMaskedApiError(error)) return null;
		const excuse = await staleBuildExcuse({ error, newVersionOut, probe });
		if (!excuse) return event;
		warn(excuse, error);
		return null;
	};
}

/**
 * The client's `handleError`: reports what is the app's fault and only logs the rest.
 *
 * - A failed connection is the visitor's: a warning.
 * - An answer with only resolver errors the API masked: a warning, the API reported them with
 *   their cause (`isMaskedApiError`).
 * - A tab on an outdated build, or an import that failed on the way (`staleBuildExcuse`): a
 *   warning.
 * - Everything else goes to `report` (Sentry's handler).
 *
 * SvelteKit sends every failed page here too, before `PageBoundary` gets a stand-in error, so this
 * is the one place that reports a page.
 */
export function clientErrorHandler<Input extends { error: unknown }, Result>({
	report,
	newVersionOut,
	probe,
	warn
}: StaleBuildChecks & {
	report: (input: Input) => Result;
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
		const excuse = await staleBuildExcuse({ error: input.error, newVersionOut, probe });
		if (excuse) {
			warn(excuse, input.error);
			return undefined;
		}
		return await report(input);
	};
}
