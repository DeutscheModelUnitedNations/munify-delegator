import { CombinedError } from '@urql/core';
import { describe, expect, test, vi } from 'vitest';
import {
	clientErrorHandler,
	dropFailedFetches,
	isFailedFetch,
	isStaleBuildError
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

describe('dropFailedFetches', () => {
	test('drops the event of a failed fetch and passes the others', () => {
		const event = { event_id: '1' };
		expect(dropFailedFetches(event, { originalException: new TypeError('Load failed') })).toBe(
			null
		);
		expect(dropFailedFetches(event, { originalException: new Error('boom') })).toBe(event);
	});

	test("drops urql's answer to a request that never reached the app", () => {
		const event = { event_id: '1' };
		const failed = new CombinedError({ networkError: new TypeError('Load failed') });
		expect(dropFailedFetches(event, { originalException: failed })).toBe(null);
		// the proxy's "Bad Gateway" while a release restarts the app
		const gateway = new CombinedError({
			networkError: new SyntaxError('JSON Parse error: Unexpected identifier "Bad"'),
			response: new Response('Bad Gateway', { status: 502 })
		});
		expect(dropFailedFetches(event, { originalException: gateway })).toBe(null);
	});

	test('drops answers carrying only resolver errors the API masked and reported', () => {
		const event = { event_id: '1' };
		const masked = new CombinedError({
			graphQLErrors: [
				{ message: 'Unexpected error.', extensions: { code: 'INTERNAL_SERVER_ERROR' } }
			]
		});
		expect(dropFailedFetches(event, { originalException: masked })).toBe(null);
	});

	test('keeps error statuses and unreadable answers of the app itself', () => {
		const event = { event_id: '1' };
		const failing = new CombinedError({
			networkError: new Error('Internal Server Error'),
			response: new Response('', { status: 500 })
		});
		expect(dropFailedFetches(event, { originalException: failing })).toBe(event);
		const unreadable = new CombinedError({
			networkError: new SyntaxError('Unexpected token < in JSON'),
			response: new Response('<html>', { status: 200 })
		});
		expect(dropFailedFetches(event, { originalException: unreadable })).toBe(event);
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
	const setup = (newVersion: boolean) => {
		const report = vi.fn(() => ({ message: 'reported' }));
		const newVersionOut = vi.fn(async () => newVersion);
		const warn = vi.fn();
		return {
			report,
			newVersionOut,
			warn,
			handle: clientErrorHandler({ report, newVersionOut, warn })
		};
	};
	const stale = new TypeError('Failed to fetch dynamically imported module: x.js');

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
});
