import { CombinedError } from '@urql/core';
import { isMaskedApiError } from '#lib/api/maskedApiError';
import { isCodedApiError } from '#lib/api/errorCodes';
import type { ErrorReport } from '#lib/logger';

/** Why a refusal the API worded for the person (`isCodedApiError`) is not reported. */
const CODED_API_ERROR = 'The API refused an operation with a coded error';

/**
 * What browsers throw at a fetch that was cancelled or never reached the server. Safari says
 * "Load failed" / "Fetch is aborted" (newer versions add the host: "Load failed
 * (delegator.munify.cloud)"), and "network error" when a response's body stream breaks off (map
 * tiles and glyphs maplibre fetches), Chrome "Failed to fetch", Firefox "NetworkError when
 * attempting to fetch resource.".
 */
const FAILED_FETCH =
	/^(Load failed|Failed to fetch|network error|NetworkError when attempting to fetch resource\.?)( \(.+\))?$/;

/**
 * Whether an error is a fetch the browser cancelled or could not send. Not a fault of the app: urql
 * aborts a live query's request when the page that held it goes away (`makeFetchSource`), and its
 * stream's pending read rejects inside urql, where nothing catches it - hundreds of unhandled
 * rejections from Safari. A failed request the app asked for still reaches Bugsink, as the
 * `CombinedError` urql answers with.
 */
export function isFailedFetch(error: unknown) {
	// a `DOMException`, which is not an `Error` everywhere, nor always from this realm; a
	// `TimeoutError` is a request given up by `AbortSignal.timeout` (#729)
	const name =
		typeof error === 'object' && error !== null ? (error as { name?: unknown }).name : undefined;
	if (name === 'AbortError' || name === 'TimeoutError') return true;
	return error instanceof TypeError && FAILED_FETCH.test(error.message);
}

/** What the proxy answers while the app restarts (a release) or it cannot reach the app. */
const GATEWAY_STATUSES = new Set([502, 503, 504]);

/**
 * What browsers say of a JSON body that ends early: Chrome "Unexpected end of JSON input", Safari
 * "JSON Parse error: Unexpected EOF", Firefox "JSON.parse: unexpected end of data". The API never
 * answers an empty or partial body; the connection broke off while it was on its way (#732).
 */
const CUT_OFF_BODY = /Unexpected end of JSON input|Unexpected EOF|unexpected end of data/;

/**
 * Whether the request never reached a running app: a fetch the browser could not send, or urql's
 * answer to one, to the proxy's gateway error, or to a body cut off on the way. Other error
 * statuses and bodies that are not JSON are the app's and still reported.
 */
function isConnectionError(error: unknown) {
	if (isFailedFetch(error)) return true;
	if (!(error instanceof CombinedError) || !error.networkError) return false;
	const { networkError } = error;
	return (
		isFailedFetch(networkError) ||
		GATEWAY_STATUSES.has(error.response?.status) ||
		(networkError instanceof SyntaxError && CUT_OFF_BODY.test(networkError.message))
	);
}

/**
 * Whether a rejection is the error SvelteKit made of a failed page: a plain `{ status, message }`
 * object (`{ status: 500, message: 'Internal Error' }` for an unexpected failure), not an `Error`.
 * A preload that fails rejects with it and nobody awaits the preload; `handleError` saw the cause
 * already and reported or logged it.
 */
export function isHandledPageError(error: unknown) {
	if (typeof error !== 'object' || error === null) return false;
	if (Object.getPrototypeOf(error) !== Object.prototype) return false;
	return (
		'status' in error &&
		typeof error.status === 'number' &&
		'message' in error &&
		typeof error.message === 'string'
	);
}

/**
 * Sends `logger.error` lines (`forwardErrors`) to Sentry: the error a line carries, or else its
 * message, with the other fields. A line whose data is only SvelteKit's error for a failure
 * `handleError` already dealt with (`isHandledPageError`, no field besides) is left out: a `<svelte:boundary>` hands
 * its `onerror` only that stand-in, after `handleError` reported or excused the real error (#890).
 */
export function clientErrorSink({
	captureException,
	captureMessage
}: {
	captureException: (error: Error, context: { extra: Record<string, unknown> }) => unknown;
	captureMessage: (
		message: string,
		context: { level: 'error'; extra: Record<string, unknown> }
	) => unknown;
}) {
	const isStandIn = (fields: ErrorReport['fields']) =>
		isHandledPageError(fields) && Object.keys(fields).length === 2;
	return ({ message, error, fields }: ErrorReport) => {
		const extra = { ...fields, logMessage: message };
		if (error) captureException(error, { extra });
		else if (!isStandIn(fields)) captureMessage(message, { level: 'error', extra });
	};
}

/**
 * What a tab still running the build from before a release runs into: chunks and stylesheets that
 * the release removed, and API fields it changed.
 */
const STALE_BUILD =
	/Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module|Unable to preload CSS|Cannot query field/;

/**
 * Safari's failed import: "Importing a module script failed." names neither the module nor why. Its
 * event carries no stack either (an unhandled rejection), so nothing in it can be acted on.
 */
const NAMELESS_IMPORT = /^Importing a module script failed\.?$/;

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

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Whether an error is Safari's failed import that names no module (`NAMELESS_IMPORT`). */
function isNamelessImport(error: unknown) {
	const message =
		typeof error === 'object' && error !== null && 'message' in error ? error.message : undefined;
	return typeof message === 'string' && NAMELESS_IMPORT.test(message);
}

/** What a request for the asset a failed import named answers now. */
export type AssetState = 'there' | 'missing' | 'unreachable';

/** How long `probeAsset` waits: `handleError` awaits it before SvelteKit shows the error page. */
const PROBE_TIMEOUT_MS = 3000;

/**
 * Asks the app whether one of its assets is there, past any cache; other hosts are not asked. A
 * request that does not settle within `PROBE_TIMEOUT_MS`, or that the proxy answers with a gateway
 * error (the app restarting), counts as unreachable.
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
		if (GATEWAY_STATUSES.has(response.status)) return 'unreachable';
		return response.ok ? 'there' : 'missing';
	} catch {
		return 'unreachable';
	}
}

/**
 * Which release the server runs, seen from the tab: a newer one than the tab's, the tab's own, or
 * none, because the server cannot be reached (`version.json` failed or answered a gateway error).
 */
export type ReleaseState = 'newer' | 'current' | 'unreachable';

/** SvelteKit's version file (`version.json` in the default `appDir`). */
const VERSION_FILE = '/_app/version.json';

/**
 * Asks for the server's release: `check` is SvelteKit's `updated.check()`, which answers `false`
 * for a failed request too, so `probe` asks whether `version.json` can be reached at all. `check`
 * has no timeout of its own: one that does not settle within `PROBE_TIMEOUT_MS` counts as
 * unreachable, so `handleError` is not held back.
 */
export async function releaseState({
	check,
	probe
}: {
	check: () => Promise<boolean>;
	probe: (url: string) => Promise<AssetState>;
}): Promise<ReleaseState> {
	const timedOut = Symbol('timed out');
	const newer = await Promise.race([check(), sleep(PROBE_TIMEOUT_MS).then(() => timedOut)]);
	if (newer === timedOut) return 'unreachable';
	if (newer) return 'newer';
	return (await probe(VERSION_FILE)) === 'there' ? 'current' : 'unreachable';
}

/**
 * How long to wait before asking again when the first answers excuse nothing: during a rolling
 * update they can come from an instance still on the old release, without the new build's assets.
 */
const RECHECK_DELAY_MS = 1500;

/** What the filters need to tell a tab on an old build from a broken one. */
type StaleBuildChecks = {
	/** Which release the server runs (`releaseState`). */
	release: () => Promise<ReleaseState>;
	probe: (url: string) => Promise<AssetState>;
	/** Waits before the second check; a timer unless a test passes its own. */
	wait?: (ms: number) => Promise<void>;
	/** The built-ins this browser lacks (`missingBuiltIns`); a test passes its own. */
	missing?: () => readonly string[];
	/** Whether a crawler runs the page (`isCrawler`); a test passes its own. */
	crawler?: () => boolean;
};

/** Why Safari's failed import naming no module, on the current build, is not reported. */
const NAMELESS_IMPORT_EXCUSE = 'An import broke off on the way and the browser named no module';

/** The excuse a release state gives, if any. */
function releaseExcuse(state: ReleaseState) {
	if (state === 'newer') return 'A tab runs the build from before the latest release';
	if (state === 'unreachable') return 'A request could not reach the server';
	return undefined;
}

/**
 * Why an error that looks like a tab on an outdated build (`isStaleBuildError`) is not the app's
 * fault, or `undefined` when it may be:
 *
 * - a newer release is out: the tab runs the old build, the next navigation loads the new one
 *   (`+layout.svelte`);
 * - the server cannot be reached (`version.json` fails or answers a gateway error, as during a
 *   rolling update): the connection failed;
 * - the asset the import named cannot be reached: the connection failed;
 * - the asset is there now: the import failed on the way (a dropped connection, or a rolling
 *   update answering from an instance without it), and the page's retry loads it.
 *
 * - Safari's import failure naming no module (`NAMELESS_IMPORT`) on the current build that the
 *   server answers: the import broke off on the way (a dropped mobile connection, a tab put to
 *   sleep, #794). Its event names no module and has no stack; a module of the current build that
 *   the server really lacks fails in every browser, and Chrome and Firefox name it, so their
 *   events still reach Bugsink with the module to probe.
 *
 * When none of these holds, everything is asked once more a moment later (`RECHECK_DELAY_MS`):
 * during a rolling update the first answers can come from an instance on the other release
 * (#729). An asset of the current build that the server still does not have, or another failure
 * that names none on the current build (`Cannot query field`), is reported.
 */
async function staleBuildExcuse({
	error,
	release,
	probe,
	wait = sleep
}: StaleBuildChecks & { error: unknown }) {
	if (!isStaleBuildError(error)) return undefined;
	const url = assetUrlOf(error);
	const excuseNow = async () => {
		const excuse = releaseExcuse(await release());
		if (excuse) return excuse;
		if (!url) return isNamelessImport(error) ? NAMELESS_IMPORT_EXCUSE : undefined;
		const state = await probe(url);
		if (state === 'unreachable') return 'A request could not reach the server';
		if (state === 'there') return 'An asset failed to load but is there now';
		return undefined;
	};
	const excuse = await excuseNow();
	if (excuse) return excuse;
	await wait(RECHECK_DELAY_MS);
	return excuseNow();
}

/** The part of a Sentry event that says where an error was thrown. */
export type StackEvent = {
	event_id?: string;
	exception?: { values?: { stacktrace?: { frames?: { filename?: string }[] } }[] };
};

/**
 * Where the app's own code is served from: its build (`/_app/`), and the dev server's modules.
 * Inline scripts (the page's own URL, or no file at all) and scripts of other hosts are not.
 */
const APP_SCRIPT = /^(?:[a-z]+:\/\/[^/]*)?\/(?:_app|src|node_modules|@fs|@id|\.svelte-kit)\//;

/**
 * Whether an event was thrown by code that is not the app's: it has a stack, and not one frame of
 * it lies in the app's scripts (`APP_SCRIPT`). In-app browsers (the Google app, Chrome on iOS
 * translating a page) inject scripts into the document; their endless recursions ("Maximum call
 * stack size exceeded" in an inline script) are theirs. An event without a stack proves nothing
 * and is kept.
 */
export function isForeignCode(event: StackEvent) {
	const frames = (event.exception?.values ?? []).flatMap((value) => value.stacktrace?.frames ?? []);
	return frames.length > 0 && !hasAppFrame(event);
}

/**
 * Rejections of scripts that are not the app's that carry no stack, so `isForeignCode` cannot
 * tell: Microsoft's link scanners (Outlook Safe Links, Defender) open links from mails and reject
 * with this string (#733).
 */
const FOREIGN_REJECTION = /^Object Not Found Matching Id:\d+, MethodName:\w+, ParamCount:\d+$/;

/**
 * Failures of the WebExtension API (`runtime.sendMessage`, `tabs.query`, …) that browser extensions
 * running in the page reject with: a call for a tab that is gone ("Invalid call to
 * runtime.sendMessage(). Tab not found.", #848) or an extension reloaded under the page
 * ("Extension context invalidated."). The app calls no extension API.
 */
const EXTENSION_API_FAILURE = /^(?:Invalid call to \w+\.\w+\(\)\.|Extension context invalidated\.)/;

/**
 * Whether a rejection is one of `FOREIGN_REJECTION`, or an error with an `EXTENSION_API_FAILURE`
 * message whose event has no frame in the app's scripts.
 */
function isForeignRejection({ error, event }: { error: unknown; event: StackEvent }) {
	if (typeof error === 'string') return FOREIGN_REJECTION.test(error);
	return error instanceof Error && EXTENSION_API_FAILURE.test(error.message) && !hasAppFrame(event);
}

/** Whether any frame of an event's stack lies in the app's scripts (`APP_SCRIPT`). */
function hasAppFrame(event: StackEvent) {
	return (event.exception?.values ?? []).some((value) =>
		(value.stacktrace?.frames ?? []).some(
			(frame) => frame.filename !== undefined && APP_SCRIPT.test(frame.filename)
		)
	);
}

/**
 * A message that is only a minified name of one or two characters (`Na`, `ra`, `Ma\`prod`): what
 * injected scripts reject with when they make an error of a value whose name was minified away
 * (#775). The app's own errors carry words, and come with frames in its scripts.
 */
const MINIFIED_NAME = /^[A-Za-z_$][\w$]?(?:`\w+)?$/;

/**
 * Whether an error is a plain `Error` whose message is only a minified name (`MINIFIED_NAME`) and
 * whose event has no frame in the app's scripts: no stack at all, native code or the page's inline
 * scripts. Nothing in it can be acted on.
 */
function isMinifiedForeignError({ error, event }: { error: unknown; event: StackEvent }) {
	return (
		error instanceof Error &&
		error.name === 'Error' &&
		MINIFIED_NAME.test(error.message) &&
		!hasAppFrame(event)
	);
}

/**
 * Whether a rejection is an object Sentry reports as "Object captured as promise rejection with
 * keys: [object has no keys]": no `Error`, an `[object Object]` by its tag, and no enumerable own
 * key. It carries no message, no stack and nothing to find its source by (#781). Svelte rejects
 * with such an object (`HYDRATION_ERROR`) after a hydration mismatch. Sentry's notion is broader
 * than a bare `{}` (#855): a class instance, an object of another realm (an iframe) or one with
 * only symbol or non-enumerable keys reads the same. The app rejects with errors only (urql's
 * `CombinedError`, SvelteKit's `{ status, message }` is `isHandledPageError`).
 */
export function isEmptyRejection(error: unknown): error is object {
	if (typeof error !== 'object' || error === null || error instanceof Error) return false;
	try {
		return (
			Object.prototype.toString.call(error) === '[object Object]' && Object.keys(error).length === 0
		);
	} catch {
		// A throwing `Symbol.toStringTag` getter (or proxy trap): keep the event.
		return false;
	}
}

/**
 * What an empty rejection (`isEmptyRejection`) is, for the warning: the name of its prototype's
 * constructor (`null` without a prototype), whether it comes from this realm, and how many own keys
 * it has, symbols and non-enumerable ones included. A bare `{}` is `Object`, this realm, 0 keys.
 */
export function emptyRejectionShape(error: object) {
	const prototype: unknown = Object.getPrototypeOf(error);
	return {
		prototype: prototypeName(prototype),
		sameRealm: error instanceof Object,
		ownKeys: Reflect.ownKeys(error).length
	};
}

/**
 * The name of a prototype's constructor, `null` for none, `undefined` when it has no name or
 * reading it throws (an inherited `constructor` getter): diagnostics never decide the drop.
 */
function prototypeName(prototype: unknown) {
	if (prototype === null) return null;
	try {
		if (typeof prototype !== 'object' || !('constructor' in prototype)) return undefined;
		const { constructor } = prototype;
		return typeof constructor === 'function' ? constructor.name : undefined;
	} catch {
		return undefined;
	}
}

/**
 * Whether an error is the `IndexSizeError` ProseMirror's `coordsAtPos` throws when a TipTap bubble
 * menu measures the selection while the editor's DOM lags behind its document (#753). It is
 * thrown in the menu's positioning timer; the menu only skips that one move and the next update
 * places it again, so nothing breaks for the user. Matched by name: the client sees the bundled
 * stack before source maps, so the frames don't name ProseMirror reliably, and the app itself
 * measures no ranges.
 */
function isEditorMeasuringError(error: unknown) {
	return (
		typeof error === 'object' &&
		error !== null &&
		'name' in error &&
		error.name === 'IndexSizeError'
	);
}

/** What `missingBuiltIns` looks at: the globals of the browser the page runs in. */
type BuiltInScope = {
	Object: object;
	Array: { prototype: object };
	structuredClone?: unknown;
};

/**
 * Built-ins the client calls without a polyfill, with the browsers that first had them. Vite
 * transpiles syntax, not built-ins: a browser without one parses the app and then fails in it
 * ("Object.hasOwn is not a function", #713). `toSorted` is the newest (Safari 16, Chrome 110).
 */
const REQUIRED_BUILT_INS: readonly [name: string, has: (scope: BuiltInScope) => boolean][] = [
	['Object.hasOwn', (scope) => 'hasOwn' in scope.Object],
	['Array.prototype.at', (scope) => 'at' in scope.Array.prototype],
	['Array.prototype.toSorted', (scope) => 'toSorted' in scope.Array.prototype],
	['structuredClone', (scope) => typeof scope.structuredClone === 'function']
];

/**
 * The built-ins the app needs that this browser lacks (`REQUIRED_BUILT_INS`); empty in a browser
 * that can run the app.
 */
export function missingBuiltIns(scope: BuiltInScope = globalThis) {
	return REQUIRED_BUILT_INS.filter(([, has]) => !has(scope)).map(([name]) => name);
}

/** Why nothing a browser lacking a required built-in throws is the app's fault. */
const UNSUPPORTED_BROWSER = 'The browser is too old to run the app';

/**
 * What search engines and link previewers name themselves: `bingbot/2.0`, `Googlebot`,
 * `YandexBot`, `DuckDuckBot`, `Applebot`, `Baiduspider`, Yahoo's `Slurp`. A lowercase letter
 * before "bot" keeps phones named after it (`CUBOT …`) out.
 */
const CRAWLER = /[a-z](?:bot|Bot)\b|crawler|spider|Slurp/;

/**
 * Whether a user agent is a crawler's. Crawlers run the page's scripts in their own environment,
 * often blocked or cut short in front of the app (bingbot's GraphQL requests answered 403, #797):
 * nothing they run into is a visitor's problem or can be acted on.
 */
export function isCrawler(userAgent: string) {
	return CRAWLER.test(userAgent);
}

/** Whether the browser running the page is a crawler (`isCrawler`). */
function browserIsCrawler() {
	return typeof navigator !== 'undefined' && isCrawler(navigator.userAgent);
}

/** Why nothing a crawler runs into is reported. */
const CRAWLER_REASON = 'A crawler ran the page';

/**
 * Why an event the app cannot act on is harmless, or `undefined`: errors of scripts that are not
 * the app's (`isForeignCode`, `isForeignRejection`, `isMinifiedForeignError`), rejections with an
 * empty object (`isEmptyRejection`) and the editor's failed selection measuring
 * (`isEditorMeasuringError`).
 */
function harmlessReason({ error, event }: { error: unknown; event: StackEvent }) {
	if (
		isForeignCode(event) ||
		isForeignRejection({ error, event }) ||
		isMinifiedForeignError({ error, event })
	)
		return 'A script that is not the app’s failed';
	if (isEmptyRejection(error)) return 'A promise was rejected with an empty object';
	if (isEditorMeasuringError(error)) return 'The editor could not measure its selection';
	return undefined;
}

/**
 * Sentry's `beforeSend`, for what reaches Sentry outside `handleError`: unhandled rejections (a
 * lazily imported component or tour whose import nobody catches, urql's aborted streams, a failed
 * preload) and `logger.error`. Drops requests that never reached a running app
 * (`isConnectionError`), answers carrying only resolver errors the API masked and reported itself
 * (`isMaskedApiError`), refusals the API worded for the person (`isCodedApiError`: not found, a
 * conflict, an ended session; an awaited toasted promise nobody caught, #734), SvelteKit's error
 * for a page `handleError` handled (`isHandledPageError`),
 * errors of scripts that are not the app's (`isForeignCode`, `isForeignRejection`,
 * `isMinifiedForeignError`), rejections with an empty object (`isEmptyRejection`), anything
 * from a browser too old to run the app (`missingBuiltIns`) or a crawler (`isCrawler`, #797), the
 * editor's failed selection
 * measuring (`isEditorMeasuringError`), and imports `staleBuildExcuse` explains, with a warning
 * for all but the first three.
 */
export function clientNoiseFilter({
	warn,
	missing = missingBuiltIns,
	crawler = browserIsCrawler,
	...checks
}: StaleBuildChecks & { warn: (message: string, error: unknown) => void }) {
	return async <Event extends StackEvent>(event: Event, hint: { originalException?: unknown }) => {
		const error = hint.originalException;
		if (isConnectionError(error) || isMaskedApiError(error) || isHandledPageError(error))
			return null;
		if (crawler()) {
			warn(CRAWLER_REASON, error);
			return null;
		}
		if (missing().length > 0) {
			warn(UNSUPPORTED_BROWSER, error);
			return null;
		}
		if (isCodedApiError(error)) {
			warn(CODED_API_ERROR, error);
			return null;
		}
		const harmless = harmlessReason({ error, event });
		if (harmless) {
			warn(harmless, isEmptyRejection(error) ? emptyRejectionShape(error) : error);
			return null;
		}
		const excuse = await staleBuildExcuse({ error, ...checks });
		if (!excuse) return event;
		warn(excuse, error);
		return null;
	};
}

/**
 * The client's `handleError`: reports what is the app's fault and only logs the rest.
 *
 * - A failed connection is the visitor's: a warning.
 * - A browser lacking a built-in the app needs (`missingBuiltIns`) cannot run it: a warning.
 * - A crawler (`isCrawler`) is nobody's visit: a warning.
 * - An answer with only resolver errors the API masked: a warning, the API reported them with
 *   their cause (`isMaskedApiError`).
 * - A refusal the API worded for the person (`isCodedApiError`): a warning, it is an expected
 *   outcome (an expired session reaching a page's load, #734).
 * - A tab on an outdated build, or an import that failed on the way (`staleBuildExcuse`): a
 *   warning.
 * - Everything else goes to `report` (Sentry's handler).
 *
 * SvelteKit sends every failed page here too, before `PageBoundary` gets a stand-in error, so this
 * is the one place that reports a page.
 */
export function clientErrorHandler<Input extends { error: unknown }, Result>({
	report,
	warn,
	...checks
}: StaleBuildChecks & {
	report: (input: Input) => Result;
	warn: (message: string, error: unknown) => void;
}) {
	const { missing = missingBuiltIns, crawler = browserIsCrawler } = checks;
	return async (input: Input): Promise<Awaited<Result> | undefined> => {
		if (isConnectionError(input.error)) {
			warn('A request could not reach the server', input.error);
			return undefined;
		}
		if (crawler()) {
			warn(CRAWLER_REASON, input.error);
			return undefined;
		}
		if (missing().length > 0) {
			warn(UNSUPPORTED_BROWSER, input.error);
			return undefined;
		}
		if (isMaskedApiError(input.error)) {
			warn('A resolver failed, the API reported it', input.error);
			return undefined;
		}
		if (isCodedApiError(input.error)) {
			warn(CODED_API_ERROR, input.error);
			return undefined;
		}
		const excuse = await staleBuildExcuse({ error: input.error, ...checks });
		if (excuse) {
			warn(excuse, input.error);
			return undefined;
		}
		return await report(input);
	};
}
