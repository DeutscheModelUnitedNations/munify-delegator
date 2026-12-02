import {
	Client,
	CombinedError,
	createRequest,
	type Exchange,
	gql,
	makeOperation,
	type Operation,
	type OperationResult
} from '@urql/core';
import { GraphQLError } from 'graphql';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { empty, makeSubject, mergeMap, onEnd, pipe, subscribe } from 'wonka';
import { createReconnectExchange, isDroppedStream, reconnectDelay } from './reconnect';

const client = new Client({ url: '/api/graphql', exchanges: [] });

const subscriptionOperation = client.createRequestOperation(
	'subscription',
	createRequest(
		gql`
			subscription committees {
				committees {
					id
				}
			}
		`,
		{}
	)
);
const teardown = makeOperation('teardown', subscriptionOperation, subscriptionOperation.context);

const data = (value: number, hasNext = true): OperationResult => ({
	operation: subscriptionOperation,
	data: { committees: [{ id: String(value) }] },
	error: undefined,
	hasNext,
	stale: false
});
/** What `fetchExchange` emits when the server closed the stream: the last data, `hasNext: false`. */
const closed = (): OperationResult => ({ ...data(1), hasNext: false });
/** What it emits when the connection broke or the server could not be reached. */
const broken = (): OperationResult => ({
	operation: subscriptionOperation,
	data: undefined,
	error: new CombinedError({ networkError: new TypeError('network error') }),
	hasNext: false,
	stale: false
});
const refused = (code: string): OperationResult => ({
	operation: subscriptionOperation,
	data: undefined,
	error: new CombinedError({
		graphQLErrors: [new GraphQLError('No', { extensions: { code } })]
	}),
	hasNext: false,
	stale: false
});

/** Runs the exchange against a fake `fetchExchange` that records what it is sent. */
function setup(options: Parameters<typeof createReconnectExchange>[0] = {}) {
	const operations = makeSubject<Operation>();
	const fetched = makeSubject<OperationResult>();
	const sent: Operation[] = [];
	const received: OperationResult[] = [];

	const exchange = createReconnectExchange({ enabled: true, random: () => 0, ...options });
	const output = exchange({
		client,
		dispatchDebug: () => {},
		forward: (forwarded) => {
			pipe(
				forwarded,
				subscribe((operation) => sent.push(operation))
			);
			return fetched.source;
		}
	})(operations.source);
	pipe(
		output,
		subscribe((result) => received.push(result))
	);

	return {
		subscribe: () => operations.next(subscriptionOperation),
		unsubscribe: () => operations.next(teardown),
		answer: (result: OperationResult) => fetched.next(result),
		sentKinds: () => sent.map((operation) => operation.kind),
		received
	};
}

describe('reconnectDelay', () => {
	it('backs off and repeats the last delay', () => {
		const delays = [0, 1, 2, 3, 4, 10].map((attempt) =>
			reconnectDelay({ attempt, delaysMs: [1000, 2000, 5000], random: () => 0 })
		);
		expect(delays).toEqual([1000, 2000, 5000, 5000, 5000, 5000]);
	});

	it('spreads clients by up to a fifth', () => {
		expect(reconnectDelay({ attempt: 0, delaysMs: [1000], random: () => 0.5 })).toBe(1100);
	});
});

describe('isDroppedStream', () => {
	it('counts a closed or broken stream as dropped', () => {
		expect(isDroppedStream(closed())).toBe(true);
		expect(isDroppedStream(broken())).toBe(true);
	});

	it('leaves running streams and ones the API refused alone', () => {
		expect(isDroppedStream(data(1))).toBe(false);
		expect(isDroppedStream(refused('FORBIDDEN'))).toBe(false);
		const query = makeOperation('query', subscriptionOperation);
		expect(isDroppedStream({ ...broken(), operation: query })).toBe(false);
	});
});

describe('createReconnectExchange', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	it('resubscribes a dropped stream after the backoff and passes the fresh data on', () => {
		const run = setup({ delaysMs: [1000, 2000] });
		run.subscribe();
		run.answer(data(1));
		run.answer(closed());

		// the end never reaches the client, which would tear the live query down
		expect(run.received).toEqual([data(1)]);
		expect(run.sentKinds()).toEqual(['subscription']);

		vi.advanceTimersByTime(999);
		expect(run.sentKinds()).toEqual(['subscription']);
		vi.advanceTimersByTime(1);
		expect(run.sentKinds()).toEqual(['subscription', 'subscription']);

		run.answer(data(2));
		expect(run.received.at(-1)).toEqual(data(2));
	});

	it('backs off further while the server stays away and starts over once it answers', () => {
		const run = setup({ delaysMs: [1000, 2000, 5000] });
		run.subscribe();
		run.answer(broken());
		vi.advanceTimersByTime(1000);
		run.answer(broken());
		vi.advanceTimersByTime(1999);
		expect(run.sentKinds()).toHaveLength(2);
		vi.advanceTimersByTime(1);
		expect(run.sentKinds()).toHaveLength(3);

		run.answer(data(3));
		run.answer(closed());
		vi.advanceTimersByTime(1000);
		expect(run.sentKinds()).toHaveLength(4);
	});

	it('gives up after the last attempt and lets the end through', () => {
		const run = setup({ delaysMs: [1000], maxAttempts: 2 });
		run.subscribe();
		run.answer(broken());
		vi.advanceTimersByTime(1000);
		run.answer(broken());
		vi.advanceTimersByTime(1000);
		run.answer(broken());

		expect(run.sentKinds()).toHaveLength(3);
		expect(run.received).toEqual([broken()]);
		vi.advanceTimersByTime(60_000);
		expect(run.sentKinds()).toHaveLength(3);
	});

	it('does not resubscribe a stream the API ended with errors', () => {
		const run = setup();
		run.subscribe();
		run.answer(refused('FORBIDDEN'));

		expect(run.received).toEqual([refused('FORBIDDEN')]);
		vi.advanceTimersByTime(60_000);
		expect(run.sentKinds()).toEqual(['subscription']);
	});

	it('never resubscribes once the client unsubscribed', () => {
		const run = setup({ delaysMs: [1000] });
		run.subscribe();
		run.answer(closed());
		run.unsubscribe();
		vi.advanceTimersByTime(60_000);

		expect(run.sentKinds()).toEqual(['subscription', 'teardown']);
	});

	it('passes everything through when disabled (on the server)', () => {
		const run = setup({ enabled: false });
		run.subscribe();
		run.answer(closed());

		expect(run.received).toEqual([closed()]);
		vi.advanceTimersByTime(60_000);
		expect(run.sentKinds()).toEqual(['subscription']);
	});
});

describe('reconnectExchange in a client', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	it('keeps the subscription open across a dropped stream and ends it on unsubscribe', () => {
		const streams: ReturnType<typeof makeSubject<OperationResult>>[] = [];
		const operationKinds: string[] = [];
		const fakeFetchExchange: Exchange = () => (operations) =>
			mergeMap((operation: Operation) => {
				operationKinds.push(operation.kind);
				if (operation.kind === 'teardown') return empty;
				const stream = makeSubject<OperationResult>();
				streams.push(stream);
				return stream.source;
			})(operations);
		const liveClient = new Client({
			url: '/api/graphql',
			exchanges: [createReconnectExchange({ enabled: true, random: () => 0 }), fakeFetchExchange]
		});
		const document = gql`
			subscription committees {
				committees {
					id
				}
			}
		`;

		const values: unknown[] = [];
		let ended = false;
		const { unsubscribe } = pipe(
			liveClient.subscription(document, {}),
			onEnd(() => (ended = true)),
			subscribe((result) => values.push(result.data))
		);
		const operation = liveClient.createRequestOperation(
			'subscription',
			createRequest(document, {})
		);
		const answer = (stream: number, result: OperationResult) =>
			streams[stream]?.next({ ...result, operation });

		answer(0, data(1));
		answer(0, broken());
		vi.advanceTimersByTime(1000);
		answer(1, data(2));

		expect(values).toEqual([data(1).data, data(2).data]);
		expect(ended).toBe(false);

		unsubscribe();
		expect(operationKinds).toEqual(['subscription', 'subscription', 'teardown']);
	});
});
