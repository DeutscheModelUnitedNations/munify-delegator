import { CombinedError } from '@urql/core';
import { describe, expect, test, vi } from 'vitest';
import {
	assetUrlOf,
	clientErrorHandler,
	clientNoiseFilter,
	isFailedFetch,
	isStaleBuildError,
	probeAsset,
	type AssetState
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
		newVersion = false,
		asset = 'missing'
	}: { newVersion?: boolean; asset?: AssetState } = {}) => {
		const newVersionOut = vi.fn(async () => newVersion);
		const probe = vi.fn(async (_url: string) => asset);
		const warn = vi.fn();
		return { newVersionOut, probe, warn, drop: clientNoiseFilter({ newVersionOut, probe, warn }) };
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
		// the proxy's "Bad Gateway" while a release restarts the app
		const gateway = new CombinedError({
			networkError: new SyntaxError('JSON Parse error: Unexpected identifier "Bad"'),
			response: new Response('Bad Gateway', { status: 502 })
		});
		expect(await dropFailedFetches(event, { originalException: gateway })).toBe(null);
	});

	test('drops answers carrying only resolver errors the API masked and reported', async () => {
		const event = { event_id: '1' };
		const masked = new CombinedError({
			graphQLErrors: [
				{ message: 'Unexpected error.', extensions: { code: 'INTERNAL_SERVER_ERROR' } }
			]
		});
		expect(await dropFailedFetches(event, { originalException: masked })).toBe(null);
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

	const stale = new TypeError('Importing a module script failed.');
	const named = new TypeError(
		'Failed to fetch dynamically imported module: https://x/_app/immutable/nodes/4.js'
	);

	test('drops an unhandled stale import once a newer build is out, with a warning', async () => {
		const { drop, warn } = setup({ newVersion: true });
		const event = { event_id: '1' };
		expect(await drop(event, { originalException: stale })).toBe(null);
		expect(warn).toHaveBeenCalledWith('A tab runs the build from before the latest release', stale);
	});

	test('keeps an unhandled stale import on the latest build that names no asset', async () => {
		const { drop, probe, warn } = setup();
		const event = { event_id: '1' };
		expect(await drop(event, { originalException: stale })).toBe(event);
		expect(probe).not.toHaveBeenCalled();
		expect(warn).not.toHaveBeenCalled();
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
		const { drop } = setup({ asset: 'missing' });
		const event = { event_id: '1' };
		expect(await drop(event, { originalException: named })).toBe(event);
	});

	test('keeps what is not a stale import without asking for a new version', async () => {
		const { drop, newVersionOut } = setup({ newVersion: true });
		const event = { event_id: '1' };
		expect(await drop(event, { originalException: new Error('boom') })).toBe(event);
		expect(newVersionOut).not.toHaveBeenCalled();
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
			.mockRejectedValueOnce(new TypeError('Failed to fetch'));
		expect(await probeAsset('/_app/immutable/nodes/4.js')).toBe('there');
		expect(await probeAsset('/_app/immutable/nodes/4.js')).toBe('missing');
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
		const newVersionOut = vi.fn(async () => newVersion);
		const probe = vi.fn(async (_url: string) => asset);
		const warn = vi.fn();
		return {
			report,
			newVersionOut,
			warn,
			handle: clientErrorHandler({ report, newVersionOut, probe, warn })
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
		const { handle, report, warn, newVersionOut } = setup(false);
		await handle({ error: new CombinedError({ networkError: new TypeError('Load failed') }) });
		await handle({ error: new TypeError('Failed to fetch') });
		expect(report).not.toHaveBeenCalled();
		expect(newVersionOut).not.toHaveBeenCalled();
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
		expect(report).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith('A resolver failed, the API reported it', masked);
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

	test('only warns when the asset of the latest build cannot be reached', async () => {
		const { handle, report, warn } = setup(false, 'unreachable');
		await handle({ error: named });
		expect(report).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith('A request could not reach the server', named);
	});
});
