import { DrizzleQueryError } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger } from '#lib/logger';
import { createRequestFailureLog, isDatabaseUnreachable } from './requestFailure';

const socketError = (code: string) => Object.assign(new Error(`connect ${code}`), { code });
const failedQuery = (cause: Error) =>
	new DrizzleQueryError('select "id" from "user" where "id" = $1', ['u1'], cause);

afterEach(() => {
	vi.restoreAllMocks();
});

describe('isDatabaseUnreachable', () => {
	it('recognises a query that could not reach Postgres', () => {
		expect(isDatabaseUnreachable(failedQuery(socketError('ECONNREFUSED')))).toBe(true);
		expect(isDatabaseUnreachable(failedQuery(socketError('57P01')))).toBe(true);
		// pg ends pending queries without a code when the server goes away under them
		expect(
			isDatabaseUnreachable(failedQuery(new Error('Connection terminated unexpectedly')))
		).toBe(true);
		// a host with several addresses fails with every one of them
		const aggregate = new AggregateError([socketError('ECONNREFUSED')], 'connect failed');
		expect(isDatabaseUnreachable(failedQuery(aggregate))).toBe(true);
		// wrapped once more, as a hook may rethrow it
		expect(
			isDatabaseUnreachable(
				new Error('loading failed', { cause: failedQuery(socketError('ENOTFOUND')) })
			)
		).toBe(true);
	});

	it('leaves failed queries and other unreachable services alone', () => {
		const syntax = Object.assign(new Error('syntax error'), { code: '42601' });
		expect(isDatabaseUnreachable(failedQuery(syntax))).toBe(false);
		expect(isDatabaseUnreachable(new Error('boom'))).toBe(false);
		// the same words outside a database query are not the database
		expect(isDatabaseUnreachable(new Error('Connection terminated unexpectedly'))).toBe(false);
		// S3 or the OIDC provider down is not the database
		expect(
			isDatabaseUnreachable(new TypeError('fetch failed', { cause: socketError('ECONNREFUSED') }))
		).toBe(false);
		expect(isDatabaseUnreachable(undefined)).toBe(false);
	});
});

describe('createRequestFailureLog', () => {
	const request = { method: 'GET', route: '/api/graphql' };

	it('reports every other failure', () => {
		const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
		const failed = createRequestFailureLog();
		failed({ error: new Error('one'), ...request });
		failed({ error: new Error('two'), ...request });
		expect(error).toHaveBeenCalledTimes(2);
		expect(error).toHaveBeenCalledWith('Request failed', expect.objectContaining(request));
	});

	it('reports the database being gone once per quiet period, warns about the rest', () => {
		const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		let now = 0;
		const failed = createRequestFailureLog({ quietMs: 1000, now: () => now });
		const outage = () => failedQuery(socketError('ECONNREFUSED'));

		for (let i = 0; i < 236; i++) failed({ error: outage(), ...request });
		expect(error).toHaveBeenCalledTimes(1);
		expect(error).toHaveBeenLastCalledWith(
			'The database cannot be reached',
			expect.objectContaining({ quieted: 0 })
		);
		expect(warn).toHaveBeenCalledTimes(235);

		// a bug in between is still its own issue
		failed({ error: new Error('bug'), ...request });
		expect(error).toHaveBeenCalledTimes(2);

		now = 1000;
		failed({ error: outage(), ...request });
		expect(error).toHaveBeenCalledTimes(3);
		expect(error).toHaveBeenLastCalledWith(
			'The database cannot be reached',
			expect.objectContaining({ quieted: 235 })
		);
	});
});
