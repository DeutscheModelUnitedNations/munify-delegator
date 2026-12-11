import { DrizzleQueryError } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { logger } from '#lib/logger';
import { CombinedError } from '@urql/core';
import {
	createDatabaseOutageHandle,
	createRequestFailureLog,
	createResolverFailureLog,
	isDatabaseUnreachable
} from './requestFailure';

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

	// what `impersonationHandle` threw while Postgres was starting up (#671, #702)
	it('takes a database still starting up for one that cannot be reached', () => {
		const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
		vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		const failed = createRequestFailureLog();
		const startingUp = () =>
			failedQuery(
				Object.assign(new Error('the database system is not yet accepting connections'), {
					code: '57P03'
				})
			);
		for (let i = 0; i < 10; i++)
			failed({ error: startingUp(), method: 'DELETE', route: undefined });
		expect(error).toHaveBeenCalledOnce();
		expect(error).toHaveBeenCalledWith('The database cannot be reached', expect.anything());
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

	it('only warns about a render that failed on resolver errors the API masked and reported', () => {
		const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		const failed = createRequestFailureLog();
		const masked = new CombinedError({
			graphQLErrors: [
				{ message: 'Unexpected error.', extensions: { code: 'INTERNAL_SERVER_ERROR' } }
			]
		});
		failed({ error: masked, ...request });
		expect(error).not.toHaveBeenCalled();
		expect(warn).toHaveBeenCalledWith(
			'Request failed on a resolver error the API reported',
			request
		);
	});
});

describe('createResolverFailureLog', () => {
	it('reports a resolver failure with its cause and field', () => {
		const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
		const failed = createResolverFailureLog();
		const cause = new Error('column "x" does not exist');
		failed({ error: cause, path: 'conference.delegations' });
		expect(error).toHaveBeenCalledWith('A resolver failed', {
			err: cause,
			path: 'conference.delegations'
		});
	});

	it('reports the database being gone once per quiet period', () => {
		const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
		const failed = createResolverFailureLog({ quietMs: 1000, now: () => 0 });
		for (let i = 0; i < 10; i++) {
			failed({ error: failedQuery(socketError('ECONNREFUSED')), path: 'conference' });
		}
		expect(error).toHaveBeenCalledOnce();
		expect(error).toHaveBeenCalledWith(
			'The database cannot be reached',
			expect.objectContaining({ path: 'conference', quieted: 0 })
		);
		expect(warn).toHaveBeenCalledTimes(9);
	});
});

describe('createDatabaseOutageHandle', () => {
	const event = { request: new Request('https://delegator.test/api/graphql'), route: { id: null } };
	const startingUp = () =>
		failedQuery(Object.assign(new Error('not yet accepting connections'), { code: '57P03' }));

	// Thrown past `sentryHandle`, each of these was its own Sentry event, and Sentry then skipped
	// `handleError`'s throttled report of the same error object (#671, #702).
	it('answers a database outage with 503 and reports it through the throttled log', async () => {
		const requestFailed = vi.fn();
		const handle = createDatabaseOutageHandle(requestFailed);
		const error = startingUp();

		const response = await handle({
			event,
			resolve: async () => {
				throw error;
			}
		});

		expect(response.status).toBe(503);
		expect(response.headers.get('retry-after')).toBe('30');
		expect(requestFailed).toHaveBeenCalledWith({ error, method: 'GET', route: undefined });
	});

	it('passes answers through and leaves every other error to sentryHandle and handleError', async () => {
		const requestFailed = vi.fn();
		const handle = createDatabaseOutageHandle(requestFailed);
		const answer = new Response('ok');
		expect(await handle({ event, resolve: () => answer })).toBe(answer);

		const bug = new Error('boom');
		await expect(
			handle({
				event,
				resolve: () => {
					throw bug;
				}
			})
		).rejects.toBe(bug);
		expect(requestFailed).not.toHaveBeenCalled();
	});
});
