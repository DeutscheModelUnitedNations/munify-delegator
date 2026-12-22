import { CombinedError } from '@urql/core';
import { describe, expect, test, vi } from 'vitest';
import { forwardErrors, logger } from '#lib/logger';
import {
	assetUrlOf,
	clientErrorHandler,
	clientErrorSink,
	clientNoiseFilter,
	isFailedFetch,
	emptyRejectionShape,
	isEmptyRejection,
	isForeignCode,
	isCrawler,
	isHandledPageError,
	isStaleBuildError,
	missingBuiltIns,
	probeAsset,
	releaseState,
	type AssetState,
	type ReleaseState
} from './sentryNoise';

describe('isFailedFetch', () => {
	test('takes cancelled and unsent fetches', () => {
		expect(isFailedFetch(new DOMException('Fetch is aborted', 'AbortError'))).toBe(true);
		expect(isFailedFetch(new TypeError('Load failed'))).toBe(true);
		expect(isFailedFetch(new TypeError('Failed to fetch'))).toBe(true);
		expect(isFailedFetch(new TypeError('NetworkError when attempting to fetch resource.'))).toBe(
			true
		);
		// newer Safari names the host
		expect(isFailedFetch(new TypeError('Load failed (delegator.munify.cloud)'))).toBe(true);
		// WebKit when a body stream breaks off (maplibre's tiles and glyphs, #687)
		expect(isFailedFetch(new TypeError('network error'))).toBe(true);
		// a request `AbortSignal.timeout` gave up on (#729)
		expect(isFailedFetch(new DOMException('signal timed out', 'TimeoutError'))).toBe(true);
	});

	test('keeps everything else', () => {
		expect(isFailedFetch(new TypeError('can\'t access property "id", x is undefined'))).toBe(false);
		expect(isFailedFetch(new TypeError('Failed to fetch dynamically imported module: x.js'))).toBe(
			false
		);
		expect(isFailedFetch(new Error('Load failed'))).toBe(false);
		expect(isFailedFetch('Load failed')).toBe(false);
	});
});

describe('clientNoiseFilter', () => {
	const setup = ({
		releases = ['current'],
		asset = 'missing',
		assets = [asset]
	}: { releases?: ReleaseState[]; asset?: AssetState; assets?: AssetState[] } = {}) => {
		const answers = [...releases];
		const release = vi.fn(
			async () => (answers.length > 1 ? answers.shift() : answers[0]) ?? 'current'
		);
		const assetAnswers = [...assets];
		const probe = vi.fn(
			async (_url: string) =>
				(assetAnswers.length > 1 ? assetAnswers.shift() : assetAnswers[0]) ?? 'missing'
		);
		const wait = vi.fn(async (_ms: number) => {});
		const warn = vi.fn();
		return {
			release,
			probe,
			wait,
			warn,
			drop: clientNoiseFilter({ release, probe, wait, warn, crawler: () => false })
		};
	};
	const dropFailedFetches = setup().drop;

	test('drops the event of a failed fetch and passes the others', async () => {
		const event = { event_id: '1' };
		expect(
			await dropFailedFetches(event, { originalException: new TypeError('Load failed') })
		).toBe(null);
		expect(await dropFailedFetches(event, { originalException: new Error('boom') })).toBe(event);
	});

	test("drops urql's answer to a request that never reached the app", async () => {
		const event = { event_id: '1' };
		const failed = new CombinedError({ networkError: new TypeError('Load failed') });
		expect(await dropFailedFetches(event, { originalException: failed })).toBe(null);
		// a request urql aborted because its page went away (Safari's wording, #690)
		const aborted = new CombinedError({
			networkError: new DOMException('The operation was aborted.', 'AbortError')
		});
		expect(await dropFailedFetches(event, { originalException: aborted })).toBe(null);
		// a live query in an awaited \$derived whose request Safari lost (#685)
		const lost = new CombinedError({
			networkError: new TypeError('Load failed (delegator.munify.cloud)')
		});
		expect(await dropFailedFetches(event, { originalException: lost })).toBe(null);
		// the proxy's "Bad Gateway" while a release restarts the app
		const gateway = new CombinedError({
			networkError: new SyntaxError('JSON Parse error: Unexpected identifier "Bad"'),
			response: new Response('Bad Gateway', { status: 502 })
		});
		expect(await dropFailedFetches(event, { originalException: gateway })).toBe(null);
		// a body the connection cut off on its way, in each browser's words (#732)
		for (const message of [
			'Unexpected end of JSON input',
			'JSON Parse error: Unexpected EOF',
			'JSON.parse: unexpected end of data at line 1 column 1 of the JSON data'
		]) {
			const cutOff = new CombinedError({
				networkError: new SyntaxError(message),
				response: new Response('', { status: 200 })
			});
			expect(await dropFailedFetches(event, { originalException: cutOff })).toBe(null);
		}
	});

	test('drops, with a warning, the stackless rejection of a mail link scanner (#733)', async () => {
		const { drop, warn } = setup();
		const event = { event_id: '1' };
		const scanner = 'Object Not Found Matching Id:2, MethodName:update, ParamCount:4';
		expect(await drop(event, { originalException: scanner })).toBe(null);
		expect(warn).toHaveBeenCalledWith('A script that is not the app’s failed', scanner);
		expect(await drop(event, { originalException: 'Object Not Found' })).toBe(event);
	});

	test('drops, with a warning, stackless failures of a browser extension (#848)', async () => {
		const { drop, warn } = setup();
		const stackless = { event_id: '1' };
		for (const message of [
			'Invalid call to runtime.sendMessage(). Tab not found.',
			'Extension context invalidated.'
		]) {
			const error = new Error(message);
			expect(await drop(stackless, { originalException: error })).toBe(null);
			expect(warn).toHaveBeenCalledWith('A script that is not the app’s failed', error);
		}
		const ours = withFrames(['https://x/_app/immutable/chunks/a.js']);
		const thrownByUs = new Error('Invalid call to runtime.sendMessage(). Tab not found.');
		expect(await drop(ours, { originalException: thrownByUs })).toBe(ours);
		const other = new Error('Invalid call to the server');
		expect(await drop(stackless, { originalException: other })).toBe(stackless);
	});

	test('drops, with a warning, the editor failing to measure its selection (#753)', async () => {
		const { drop, warn } = setup();
		const event = { event_id: '1' };
		const error = new DOMException(
			'Index or size is negative or greater than the allowed amount',
			'IndexSizeError'
		);
		expect(await drop(event, { originalException: error })).toBe(null);
		expect(warn).toHaveBeenCalledWith('The editor could not measure its selection', error);
		const other = new DOMException('The operation is insecure.', 'SecurityError');
		expect(await drop(event, { originalException: other })).toBe(event);
	});

	test('drops, with a warning, what a script that is not the app’s threw (#700, #716)', async () => {
		const { drop, warn } = setup();
		const error = new RangeError('Maximum call stack size exceeded.');
		const injected = withFrames([
			'https://delegator.munify.cloud/my-account?redirect=%2Fdashboard',
			'https://delegator.munify.cloud/my-account?redirect=%2Fdashboard'
		]);
		expect(await drop(injected, { originalException: error })).toBe(null);
		expect(warn).toHaveBeenCalledWith('A script that is not the app’s failed', error);
		const ours = withFrames(['undefined', 'https://x/_app/immutable/chunks/a.js']);
		expect(await drop(ours, { originalException: error })).toBe(ours);
	});

	test('drops, with a warning, stackless errors named only by a minified name (#775)', async () => {
		const { drop, warn } = setup();
		const stackless = { event_id: '1' };
		for (const message of ['Na', 'ra', 'Ma`prod']) {
			const error = new Error(message);
			expect(await drop(stackless, { originalException: error })).toBe(null);
			expect(warn).toHaveBeenCalledWith('A script that is not the app’s failed', error);
		}
		const native = withFrames(['[native code]', '[native code]']);
		expect(await drop(native, { originalException: new Error('Ma`prod') })).toBe(null);
	});

	test('keeps short messages thrown in the app, and errors with words or another type', async () => {
		const { drop, warn } = setup();
		const ours = withFrames(['https://x/_app/immutable/chunks/a.js']);
		expect(await drop(ours, { originalException: new Error('Na') })).toBe(ours);
		const stackless = { event_id: '1' };
		for (const error of [
			new Error('Not found'),
			new Error('Something broke'),
			new Error('boom'),
			new Error(''),
			new TypeError('Na')
		]) {
			expect(await drop(stackless, { originalException: error })).toBe(stackless);
		}
		expect(warn).not.toHaveBeenCalled();
	});

	test('drops, with a warning, a rejection with an empty object (#781)', async () => {
		const { drop, warn } = setup();
		const event = { event_id: '1' };
		const empty = {};
		expect(await drop(event, { originalException: empty })).toBe(null);
		expect(warn).toHaveBeenCalledWith('A promise was rejected with an empty object', {
			prototype: 'Object',
			sameRealm: true,
			ownKeys: 0
		});
		expect(await drop(event, { originalException: { reason: 'x' } })).toBe(event);
	});

	test('drops what Sentry reports as an object without keys, naming its shape (#855)', async () => {
		const { drop, warn } = setup();
		const event = { event_id: '1' };
		class Hidden {}
		const hidden = Object.defineProperty(new Hidden(), Symbol.for('state'), { value: 1 });
		expect(await drop(event, { originalException: hidden })).toBe(null);
		expect(warn).toHaveBeenCalledWith('A promise was rejected with an empty object', {
			prototype: 'Hidden',
			sameRealm: true,
			ownKeys: 1
		});
	});

	test('drops answers carrying only resolver errors the API masked and reported', async () => {
		const event = { event_id: '1' };
		const masked = new CombinedError({
			graphQLErrors: [
				{ message: 'Unexpected error.', extensions: { code: 'INTERNAL_SERVER_ERROR' } }
			]
		});
		expect(await dropFailedFetches(event, { originalException: masked })).toBe(null);
		// urql's `[Network] [GraphQL] Unexpected error.`: the same answer as the network error (#837)
		const wrapped = new CombinedError({ networkError: masked });
		expect(await dropFailedFetches(event, { originalException: wrapped })).toBe(null);
	});

	test('drops refusals the API worded for the person, with a warning (#734)', async () => {
		const { drop, warn } = setup();
		const event = { event_id: '1' };
		const conflict = new CombinedError({
			graphQLErrors: [{ message: 'Already taken', extensions: { code: 'CONFLICT' } }]
		});
		expect(await drop(event, { originalException: conflict })).toBe(null);
		expect(warn).toHaveBeenCalledWith('The API refused an operation with a coded error', conflict);
	});

	test('keeps a failure with one uncoded error among coded ones', async () => {
		const event = { event_id: '1' };
		const mixed = new CombinedError({
			graphQLErrors: [
				{ message: 'Not found', extensions: { code: 'NOT_FOUND' } },
				{ message: 'Cannot return null for non-nullable field User.email.' }
			]
		});
		expect(await dropFailedFetches(event, { originalException: mixed })).toBe(event);
	});

	test('keeps error statuses and unreadable answers of the app itself', async () => {
		const event = { event_id: '1' };
		const failing = new CombinedError({
			networkError: new Error('Internal Server Error'),
			response: new Response('', { status: 500 })
		});
		expect(await dropFailedFetches(event, { originalException: failing })).toBe(event);
		const unreadable = new CombinedError({
			networkError: new SyntaxError('Unexpected token < in JSON'),
			response: new Response('<html>', { status: 200 })
		});
		expect(await dropFailedFetches(event, { originalException: unreadable })).toBe(event);
	});

	test('drops the error SvelteKit rejects a failed preload with, handleError had it', async () => {
		const event = { event_id: '1' };
		const placeholder = { status: 500, message: 'Internal Error' };
		expect(await dropFailedFetches(event, { originalException: placeholder })).toBe(null);
	});

	const stale = new TypeError('Importing a module script failed.');
	const named = new TypeError(
		'Failed to fetch dynamically imported module: https://x/_app/immutable/nodes/4.js'
	);

	test('drops an unhandled stale import once a newer build is out, with a warning', async () => {
		const { drop, warn } = setup({ releases: ['newer'] });
		const event = { event_id: '1' };
		expect(await drop(event, { originalException: stale })).toBe(null);
		expect(warn).toHaveBeenCalledWith('A tab runs the build from before the latest release', stale);
	});

	test("drops, with a warning, Safari's import naming no module on the latest build (#794)", async () => {
		const { drop, probe, wait, warn } = setup();
		const event = { event_id: '1' };
		expect(await drop(event, { originalException: stale })).toBe(null);
		// nothing to probe, nothing a second ask could change
		expect(probe).not.toHaveBeenCalled();
		expect(wait).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith(
			'An import broke off on the way and the browser named no module',
			stale
		);
	});

	test('keeps another failure naming no asset on the latest build, asked twice', async () => {
		const { drop, probe, release, wait, warn } = setup();
		const event = { event_id: '1' };
		const field = new CombinedError({
			graphQLErrors: [{ message: 'Cannot query field "x" on type "Query".' }]
		});
		expect(await drop(event, { originalException: field })).toBe(event);
		expect(probe).not.toHaveBeenCalled();
		// asked twice, a moment apart: a rolling update may answer from an old instance first
		expect(release).toHaveBeenCalledTimes(2);
		expect(wait).toHaveBeenCalledOnce();
		expect(warn).not.toHaveBeenCalled();
	});

	test('drops a stale import while version.json cannot be reached (a rolling update, #686)', async () => {
		const { drop, wait, warn } = setup({ releases: ['unreachable'] });
		const event = { event_id: '1' };
		expect(await drop(event, { originalException: stale })).toBe(null);
		expect(wait).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith('A request could not reach the server', stale);
	});

	test('drops a stale failure naming no asset when the second check finds a newer build', async () => {
		const { drop, release, warn } = setup({ releases: ['current', 'newer'] });
		const event = { event_id: '1' };
		const field = new CombinedError({
			graphQLErrors: [{ message: 'Cannot query field "x" on type "Query".' }]
		});
		expect(await drop(event, { originalException: field })).toBe(null);
		expect(release).toHaveBeenCalledTimes(2);
		expect(warn).toHaveBeenCalledWith('A tab runs the build from before the latest release', field);
	});

	test('drops an import of the latest build whose asset is there now or unreachable', async () => {
		const event = { event_id: '1' };
		const there = setup({ asset: 'there' });
		expect(await there.drop(event, { originalException: named })).toBe(null);
		expect(there.probe).toHaveBeenCalledWith('https://x/_app/immutable/nodes/4.js');
		const offline = setup({ asset: 'unreachable' });
		expect(await offline.drop(event, { originalException: named })).toBe(null);
		expect(offline.warn).toHaveBeenCalledWith('A request could not reach the server', named);
	});

	test('keeps an import of the latest build whose asset the server does not have', async () => {
		const { drop, probe, wait } = setup({ asset: 'missing' });
		const event = { event_id: '1' };
		expect(await drop(event, { originalException: named })).toBe(event);
		// asked twice, a moment apart, before it is reported
		expect(probe).toHaveBeenCalledTimes(2);
		expect(wait).toHaveBeenCalledOnce();
	});

	test('drops an import whose asset a rolling update had not served yet at the first ask (#729)', async () => {
		const there = setup({ assets: ['missing', 'there'] });
		const event = { event_id: '1' };
		expect(await there.drop(event, { originalException: named })).toBe(null);
		expect(there.warn).toHaveBeenCalledWith('An asset failed to load but is there now', named);
		const newer = setup({ releases: ['current', 'newer'] });
		expect(await newer.drop(event, { originalException: named })).toBe(null);
		expect(newer.probe).toHaveBeenCalledOnce();
	});

	test('keeps what is not a stale import without asking for a new version', async () => {
		const { drop, release } = setup({ releases: ['newer'] });
		const event = { event_id: '1' };
		expect(await drop(event, { originalException: new Error('boom') })).toBe(event);
		expect(release).not.toHaveBeenCalled();
	});
});

describe('assetUrlOf', () => {
	test('takes the module or stylesheet a failed import names', () => {
		expect(
			assetUrlOf(
				new TypeError(
					'Failed to fetch dynamically imported module: https://x.example/_app/immutable/nodes/4.DE5yvb_I.js'
				)
			)
		).toBe('https://x.example/_app/immutable/nodes/4.DE5yvb_I.js');
		expect(
			assetUrlOf(
				new Error('Unable to preload CSS for /_app/immutable/assets/Markdown.BEIuAah9.css')
			)
		).toBe('/_app/immutable/assets/Markdown.BEIuAah9.css');
	});

	test('takes nothing from errors that name no asset', () => {
		expect(assetUrlOf(new TypeError('Importing a module script failed.'))).toBeUndefined();
		expect(assetUrlOf('https://x/_app/a.js')).toBeUndefined();
	});
});

describe('probeAsset', () => {
	test('asks the app past the cache and reads its answer', async () => {
		const fetchMock = vi
			.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce(new Response(null, { status: 200 }))
			.mockResolvedValueOnce(new Response(null, { status: 404 }))
			.mockResolvedValueOnce(new Response(null, { status: 502 }))
			.mockRejectedValueOnce(new TypeError('Failed to fetch'));
		expect(await probeAsset('/_app/immutable/nodes/4.js')).toBe('there');
		expect(await probeAsset('/_app/immutable/nodes/4.js')).toBe('missing');
		// the proxy while the app restarts
		expect(await probeAsset('/_app/immutable/nodes/4.js')).toBe('unreachable');
		expect(await probeAsset('/_app/immutable/nodes/4.js')).toBe('unreachable');
		expect(fetchMock).toHaveBeenCalledWith(
			new URL('/_app/immutable/nodes/4.js', location.href),
			expect.objectContaining({ method: 'HEAD', cache: 'no-store' })
		);
		fetchMock.mockRestore();
	});

	test('gives up on a request that does not settle, so the error page is not held back', async () => {
		vi.useFakeTimers();
		const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(
			(_input, init) =>
				new Promise((_resolve, reject) => {
					init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
				})
		);
		const state = probeAsset('/_app/immutable/nodes/4.js');
		await vi.advanceTimersByTimeAsync(3000);
		expect(await state).toBe('unreachable');
		fetchMock.mockRestore();
		vi.useRealTimers();
	});

	test('does not ask other hosts', async () => {
		const fetchMock = vi.spyOn(globalThis, 'fetch');
		expect(await probeAsset('https://elsewhere.example/a.js')).toBe('missing');
		expect(fetchMock).not.toHaveBeenCalled();
		fetchMock.mockRestore();
	});
});

describe('releaseState', () => {
	test("is newer when SvelteKit's check finds a newer release", async () => {
		const probe = vi.fn(async (_url: string): Promise<AssetState> => 'there');
		expect(await releaseState({ check: async () => true, probe })).toBe('newer');
		expect(probe).not.toHaveBeenCalled();
	});

	test('tells the current release from a server that cannot be reached', async () => {
		const there = vi.fn(async (_url: string): Promise<AssetState> => 'there');
		expect(await releaseState({ check: async () => false, probe: there })).toBe('current');
		expect(there).toHaveBeenCalledWith('/_app/version.json');
		const gone = async (_url: string): Promise<AssetState> => 'unreachable';
		expect(await releaseState({ check: async () => false, probe: gone })).toBe('unreachable');
	});

	test('gives up on a version check that does not settle, so the error page is not held back', async () => {
		vi.useFakeTimers();
		const probe = vi.fn(async (_url: string): Promise<AssetState> => 'there');
		const state = releaseState({ check: () => new Promise<boolean>(() => {}), probe });
		await vi.advanceTimersByTimeAsync(3000);
		expect(await state).toBe('unreachable');
		expect(probe).not.toHaveBeenCalled();
		vi.useRealTimers();
	});
});

/** A Sentry event whose stack has frames in `filenames`, a file missing for `undefined`. */
function withFrames(filenames: (string | undefined)[]) {
	return {
		event_id: '1',
		exception: {
			values: [{ stacktrace: { frames: filenames.map((filename) => ({ filename })) } }]
		}
	};
}

describe('isForeignCode', () => {
	test('takes stacks without a frame in the app’s scripts', () => {
		// an inline script, with no file (#700) or the page's own URL (#716)
		expect(isForeignCode(withFrames([undefined]))).toBe(true);
		expect(isForeignCode(withFrames(['undefined']))).toBe(true);
		expect(isForeignCode(withFrames(['https://x/my-account', 'https://x/my-account']))).toBe(true);
		expect(isForeignCode(withFrames(['https://extension.example/inject.js']))).toBe(true);
		// a path that merely mentions the build is not in it
		expect(isForeignCode(withFrames(['https://x/dashboard?next=/_app/x.js']))).toBe(true);
	});

	test('keeps stacks through the app’s scripts, and events without a stack', () => {
		expect(
			isForeignCode(withFrames(['undefined', 'https://x/_app/immutable/chunks/CdVEcELa.js']))
		).toBe(false);
		expect(isForeignCode(withFrames(['/_app/immutable/entry/app.Dvoa6GH0.js']))).toBe(false);
		// the dev server
		expect(isForeignCode(withFrames(['https://localhost:5173/src/hooks.client.ts']))).toBe(false);
		expect(
			isForeignCode(withFrames(['https://localhost:5173/node_modules/.vite/deps/svelte.js']))
		).toBe(false);
		expect(isForeignCode({})).toBe(false);
		expect(isForeignCode({ exception: { values: [{}] } })).toBe(false);
		expect(isForeignCode(withFrames([]))).toBe(false);
	});
});

describe('isEmptyRejection', () => {
	test('takes objects without a key', () => {
		expect(isEmptyRejection({})).toBe(true);
		expect(isEmptyRejection(Object.create(null))).toBe(true);
	});

	test('takes every object Sentry reports without keys (#855)', () => {
		expect(isEmptyRejection({ [Symbol('x')]: 1 })).toBe(true);
		expect(isEmptyRejection(Object.defineProperty({}, 'hidden', { value: 1 }))).toBe(true);
		expect(isEmptyRejection(new (class Empty {})())).toBe(true);
	});

	test('keeps errors, objects with keys and other values', () => {
		expect(isEmptyRejection(new Error())).toBe(false);
		expect(isEmptyRejection(Object.create(Error.prototype))).toBe(false);
		expect(isEmptyRejection({ status: 500 })).toBe(false);
		expect(isEmptyRejection(new Event('unhandledrejection'))).toBe(false);
		expect(isEmptyRejection([])).toBe(false);
		expect(isEmptyRejection(new Map())).toBe(false);
		expect(isEmptyRejection(null)).toBe(false);
		expect(isEmptyRejection(undefined)).toBe(false);
		expect(isEmptyRejection('')).toBe(false);
	});

	test('keeps an object whose tag getter throws', () => {
		const throwingTag = Object.defineProperty({}, Symbol.toStringTag, {
			get() {
				throw new Error('tag getter');
			}
		});
		expect(isEmptyRejection(throwingTag)).toBe(false);
	});
});

describe('emptyRejectionShape', () => {
	test('names the prototype, the realm and every own key', () => {
		expect(emptyRejectionShape({})).toEqual({ prototype: 'Object', sameRealm: true, ownKeys: 0 });
		expect(emptyRejectionShape(Object.create(null))).toEqual({
			prototype: null,
			sameRealm: false,
			ownKeys: 0
		});
		expect(emptyRejectionShape({ [Symbol('x')]: 1 })).toMatchObject({ ownKeys: 1 });
	});

	test('falls back to no name when the constructor getter throws', () => {
		const prototype = Object.defineProperty(Object.create(null), 'constructor', {
			get() {
				throw new Error('constructor getter');
			}
		});
		expect(emptyRejectionShape(Object.create(prototype))).toEqual({
			prototype: undefined,
			sameRealm: false,
			ownKeys: 0
		});
	});
});

describe('isHandledPageError', () => {
	test("takes SvelteKit's plain error objects", () => {
		expect(isHandledPageError({ status: 500, message: 'Internal Error' })).toBe(true);
		expect(isHandledPageError({ status: 404, message: 'Not Found' })).toBe(true);
	});

	test('keeps errors and other values', () => {
		const error = Object.assign(new Error('Internal Error'), { status: 500 });
		expect(isHandledPageError(error)).toBe(false);
		expect(isHandledPageError({ message: 'Internal Error' })).toBe(false);
		expect(isHandledPageError({ status: '500', message: 'Internal Error' })).toBe(false);
		expect(isHandledPageError(null)).toBe(false);
		expect(isHandledPageError('Internal Error')).toBe(false);
	});
});

describe('clientErrorSink', () => {
	function setup() {
		const captureException = vi.fn();
		const captureMessage = vi.fn();
		const stop = forwardErrors(clientErrorSink({ captureException, captureMessage }));
		return { captureException, captureMessage, stop };
	}

	test("sends nothing for a boundary's stand-in, handleError had the error (#890)", () => {
		const { captureException, captureMessage, stop } = setup();
		logger.error('Failed to load user card tab', { status: 500, message: 'Internal Error' });
		stop();
		expect(captureException).not.toHaveBeenCalled();
		expect(captureMessage).not.toHaveBeenCalled();
	});

	test('sends the error a line carries, or its message, with the other fields', () => {
		const { captureException, captureMessage, stop } = setup();
		const error = new Error('boom');
		logger.error('Failed to load user card tab', error);
		logger.error('Saving failed', { err: error, status: 500, message: 'Internal Error' });
		logger.error('Unexpected answer', { status: 500 });
		logger.error('Write failed', { status: 500, message: 'No answer', detail: 'x' });
		logger.error('Nothing else known');
		stop();
		expect(captureException.mock.calls).toEqual([
			[error, { extra: { logMessage: 'Failed to load user card tab' } }],
			[error, { extra: { status: 500, message: 'Internal Error', logMessage: 'Saving failed' } }]
		]);
		expect(captureMessage.mock.calls).toEqual([
			[
				'Unexpected answer',
				{ level: 'error', extra: { status: 500, logMessage: 'Unexpected answer' } }
			],
			[
				'Write failed',
				{
					level: 'error',
					extra: { status: 500, message: 'No answer', detail: 'x', logMessage: 'Write failed' }
				}
			],
			['Nothing else known', { level: 'error', extra: { logMessage: 'Nothing else known' } }]
		]);
	});
});

describe('isStaleBuildError', () => {
	test('takes what a tab on the build before a release runs into', () => {
		for (const message of [
			'Importing a module script failed.',
			'Failed to fetch dynamically imported module: https://x/_app/immutable/nodes/3.js',
			'error loading dynamically imported module: https://x/_app/immutable/nodes/3.js',
			'Unable to preload CSS for /_app/immutable/assets/3.css'
		]) {
			expect(isStaleBuildError(new TypeError(message))).toBe(true);
		}
		const gone = new CombinedError({
			graphQLErrors: [{ message: 'Cannot query field "info" on type "Conference".' }]
		});
		expect(isStaleBuildError(gone)).toBe(true);
	});

	test('keeps everything else', () => {
		expect(isStaleBuildError(new TypeError('x is undefined'))).toBe(false);
		expect(isStaleBuildError({ message: 'Internal Error' })).toBe(false);
		expect(isStaleBuildError('Unable to preload CSS')).toBe(false);
		expect(isStaleBuildError(null)).toBe(false);
	});
});

describe('clientErrorHandler', () => {
	const setup = (newVersion: boolean, asset: AssetState = 'missing') => {
		const report = vi.fn(() => ({ message: 'reported' }));
		const release = vi.fn(async (): Promise<ReleaseState> => (newVersion ? 'newer' : 'current'));
		const probe = vi.fn(async (_url: string) => asset);
		const wait = vi.fn(async (_ms: number) => {});
		const warn = vi.fn();
		return {
			report,
			release,
			warn,
			handle: clientErrorHandler({ report, release, probe, wait, warn, crawler: () => false })
		};
	};
	const stale = new TypeError('Failed to fetch dynamically imported module: x.js');
	const named = new TypeError(
		'Failed to fetch dynamically imported module: https://x/_app/immutable/nodes/4.js'
	);

	test("reports what is the app's fault", async () => {
		const { handle, report, warn } = setup(true);
		const input = { error: new Error('boom') };
		expect(await handle(input)).toEqual({ message: 'reported' });
		expect(report).toHaveBeenCalledWith(input);
		expect(warn).not.toHaveBeenCalled();
	});

	test('only warns about a failed connection', async () => {
		const { handle, report, warn, release } = setup(false);
		await handle({ error: new CombinedError({ networkError: new TypeError('Load failed') }) });
		await handle({ error: new TypeError('Failed to fetch') });
		expect(report).not.toHaveBeenCalled();
		expect(release).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledTimes(2);
	});

	test('only warns about resolver errors the API masked and reported', async () => {
		const { handle, report, warn } = setup(false);
		const masked = new CombinedError({
			graphQLErrors: [
				{ message: 'Unexpected error.', extensions: { code: 'INTERNAL_SERVER_ERROR' } }
			]
		});
		await handle({ error: masked });
		const wrapped = new CombinedError({ networkError: masked });
		await handle({ error: wrapped });
		expect(report).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith('A resolver failed, the API reported it', masked);
		expect(warn).toHaveBeenCalledWith('A resolver failed, the API reported it', wrapped);
	});

	test('only warns about a refusal the API worded for the person (#734)', async () => {
		const { handle, report, warn } = setup(false);
		const signedOut = new CombinedError({
			graphQLErrors: [{ message: 'Sign in', extensions: { code: 'UNAUTHENTICATED' } }]
		});
		await handle({ error: signedOut });
		expect(report).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith('The API refused an operation with a coded error', signedOut);
	});

	test('only warns about a tab on an old build once a newer one is out', async () => {
		const { handle, report, warn } = setup(true);
		expect(await handle({ error: stale })).toBeUndefined();
		expect(report).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledOnce();
	});

	test('reports the same error when no newer build is out', async () => {
		const { handle, report, warn } = setup(false);
		await handle({ error: stale });
		expect(report).toHaveBeenCalledOnce();
		expect(warn).not.toHaveBeenCalled();
	});

	test('only warns when the asset of the latest build is there now (a rolling update)', async () => {
		const { handle, report, warn } = setup(false, 'there');
		await handle({ error: named });
		expect(report).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith('An asset failed to load but is there now', named);
	});

	test("only warns about Safari's import naming no module on the latest build (#794)", async () => {
		const { handle, report, warn } = setup(false);
		const nameless = new TypeError('Importing a module script failed.');
		await handle({ error: nameless });
		expect(report).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith(
			'An import broke off on the way and the browser named no module',
			nameless
		);
	});

	test('only warns when the asset of the latest build cannot be reached', async () => {
		const { handle, report, warn } = setup(false, 'unreachable');
		await handle({ error: named });
		expect(report).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith('A request could not reach the server', named);
	});
});

describe('missingBuiltIns', () => {
	/** The globals of a browser with every built-in the app needs. */
	const modern = () => ({
		Object: { hasOwn: () => true },
		Array: { prototype: { at: () => undefined, toSorted: () => [] } },
		structuredClone: () => undefined
	});

	test('finds nothing missing in a current browser, this one included', () => {
		expect(missingBuiltIns(modern())).toEqual([]);
		expect(missingBuiltIns()).toEqual([]);
	});

	test('names what an old browser lacks (Safari 15.3, #713)', () => {
		expect(
			missingBuiltIns({
				...modern(),
				Object: {},
				Array: { prototype: {} },
				structuredClone: undefined
			})
		).toEqual([
			'Object.hasOwn',
			'Array.prototype.at',
			'Array.prototype.toSorted',
			'structuredClone'
		]);
		// Safari 15.4 to 15.6: everything but toSorted
		expect(missingBuiltIns({ ...modern(), Array: { prototype: { at: () => undefined } } })).toEqual(
			['Array.prototype.toSorted']
		);
	});
});

describe('a browser too old to run the app', () => {
	const checks = {
		release: async (): Promise<ReleaseState> => 'current',
		probe: async (_url: string): Promise<AssetState> => 'missing',
		wait: async (_ms: number) => {},
		missing: () => ['Object.hasOwn']
	};
	const error = new TypeError('Object.hasOwn is not a function');

	test('has its events dropped with a warning', async () => {
		const warn = vi.fn();
		const drop = clientNoiseFilter({ ...checks, warn });
		expect(await drop({ event_id: '1' }, { originalException: error })).toBe(null);
		expect(warn).toHaveBeenCalledWith('The browser is too old to run the app', error);
	});

	test('has its failed pages logged, not reported', async () => {
		const warn = vi.fn();
		const report = vi.fn();
		const handle = clientErrorHandler({ ...checks, warn, report });
		expect(await handle({ error })).toBeUndefined();
		expect(report).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith('The browser is too old to run the app', error);
	});

	test('a current browser still reports', async () => {
		const report = vi.fn(() => 'reported');
		const handle = clientErrorHandler({ ...checks, missing: () => [], warn: vi.fn(), report });
		expect(await handle({ error })).toBe('reported');
	});
});

describe('isCrawler', () => {
	test('takes search engines and link previewers', () => {
		// the user agent of #797
		expect(
			isCrawler(
				'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/136.0.0.0 Safari/537.36'
			)
		).toBe(true);
		expect(
			isCrawler('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')
		).toBe(true);
		expect(isCrawler('Mozilla/5.0 (compatible; YandexBot/3.0)')).toBe(true);
		expect(isCrawler('DuckDuckBot/1.1; (+http://duckduckgo.com/duckduckbot.html)')).toBe(true);
		expect(isCrawler('Mozilla/5.0 (compatible; Baiduspider/2.0)')).toBe(true);
		expect(isCrawler('Mozilla/5.0 (compatible; Yahoo! Slurp)')).toBe(true);
	});

	test('keeps browsers, headless ones and phones named after "bot"', () => {
		expect(
			isCrawler(
				'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1'
			)
		).toBe(false);
		expect(
			isCrawler(
				'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/140.0.0.0 Safari/537.36'
			)
		).toBe(false);
		expect(
			isCrawler(
				'Mozilla/5.0 (Linux; Android 11; CUBOT X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36'
			)
		).toBe(false);
	});
});

describe('a crawler running the page (#797)', () => {
	const checks = {
		release: async (): Promise<ReleaseState> => 'current',
		probe: async (_url: string): Promise<AssetState> => 'missing',
		wait: async (_ms: number) => {},
		crawler: () => true
	};
	// what bingbot's GraphQL requests were answered with
	const forbidden = new CombinedError({
		networkError: new Error('Forbidden'),
		response: { status: 403 }
	});

	test('has its events dropped with a warning', async () => {
		const warn = vi.fn();
		const drop = clientNoiseFilter({ ...checks, warn });
		expect(await drop({ event_id: '1' }, { originalException: forbidden })).toBe(null);
		expect(warn).toHaveBeenCalledWith('A crawler ran the page', forbidden);
	});

	test('has its failed pages logged, not reported', async () => {
		const warn = vi.fn();
		const report = vi.fn();
		const handle = clientErrorHandler({ ...checks, warn, report });
		expect(await handle({ error: forbidden })).toBeUndefined();
		expect(report).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith('A crawler ran the page', forbidden);
	});

	test('a visitor still reports the same answer', async () => {
		const report = vi.fn(() => 'reported');
		const handle = clientErrorHandler({ ...checks, crawler: () => false, warn: vi.fn(), report });
		expect(await handle({ error: forbidden })).toBe('reported');
	});
});
