import type { Exchange, Operation, OperationResult } from '@urql/core';
import { filter, makeSubject, merge, onPush, pipe } from 'wonka';
import { browser } from '$app/env';
import { logger } from '#lib/logger';

/** Waits before each resubscription; the last one repeats. */
const RECONNECT_DELAYS_MS = [1_000, 2_000, 5_000, 10_000, 30_000];

/**
 * Resubscriptions in a row that may fail before a stream is given up: with the delays above about
 * eight minutes, long enough for a restart or a rolling update, short enough not to hammer a server
 * that is gone for good.
 */
const MAX_RECONNECT_ATTEMPTS = 20;

/**
 * The wait before resubscription number `attempt` (counted from 0), stretched by up to a fifth at
 * random so the live queries of many open pages do not all come back in the same instant.
 */
export function reconnectDelay({
	attempt,
	delaysMs = RECONNECT_DELAYS_MS,
	random = Math.random
}: {
	attempt: number;
	delaysMs?: readonly number[];
	random?: () => number;
}) {
	const base = delaysMs[Math.min(attempt, delaysMs.length - 1)] ?? 0;
	return Math.round(base * (1 + random() / 5));
}

/**
 * Whether a subscription result is its stream's end and that end is worth resubscribing for: the
 * connection broke or the server closed it (a restart, a rolling update). A stream the API ended
 * with GraphQL errors (not allowed, not found, invalid) is ended on purpose and stays ended.
 */
export function isDroppedStream(result: OperationResult) {
	if (result.operation.kind !== 'subscription' || result.hasNext) return false;
	if (!result.error) return true;
	return !!result.error.networkError || result.error.graphQLErrors.length === 0;
}

type Timers = {
	set: (run: () => void, ms: number) => ReturnType<typeof setTimeout>;
	clear: (timer: ReturnType<typeof setTimeout>) => void;
};

const defaultTimers: Timers = {
	set: (run, ms) => setTimeout(run, ms),
	clear: (timer) => clearTimeout(timer)
};

/**
 * Resubscribes live queries whose server-sent-events stream dropped.
 *
 * Neither urql's `fetchExchange` nor rumble's live query reconnects: when the server restarts the
 * stream ends with a last result (`hasNext: false`, a network error or just the end), the client
 * tears the subscription down, and the page keeps its last data without ever updating again. This
 * exchange sits right before `fetchExchange`, keeps such an end from reaching the client and, after
 * a backoff ({@link RECONNECT_DELAYS_MS}), sends the same operation to `fetchExchange` again. The
 * server answers a new subscription with the current state first (smart subscriptions push on the
 * first pull), so the page catches up on what changed meanwhile.
 *
 * Any answer on the new stream starts the count over. It gives up, letting the end through, after
 * {@link MAX_RECONNECT_ATTEMPTS} failed resubscriptions in a row or when the API ended the stream with
 * GraphQL errors. A subscription the client tore down (the component went away) is never resumed.
 * Browser only: on the server nothing stays subscribed.
 *
 * Under HTTP/1.1 (`DEV_HTTP=1`) the resubscriptions queue behind the six-connection limit like the
 * streams they replace; they never hold more connections than before the drop.
 */
export function createReconnectExchange({
	enabled = browser,
	delaysMs = RECONNECT_DELAYS_MS,
	maxAttempts = MAX_RECONNECT_ATTEMPTS,
	random = Math.random,
	timers = defaultTimers
}: {
	enabled?: boolean;
	delaysMs?: readonly number[];
	maxAttempts?: number;
	random?: () => number;
	timers?: Timers;
} = {}): Exchange {
	return ({ forward }) =>
		(operations) => {
			if (!enabled) return forward(operations);

			/** Open subscriptions by operation key: failed resubscriptions in a row, the pending one. */
			const streams = new Map<
				number,
				{ failures: number; timer: ReturnType<typeof setTimeout> | undefined }
			>();
			const resubscriptions = makeSubject<Operation>();

			const forget = (key: number) => {
				const stream = streams.get(key);
				if (stream?.timer !== undefined) timers.clear(stream.timer);
				streams.delete(key);
			};

			const track = (operation: Operation) => {
				if (operation.kind === 'teardown') forget(operation.key);
				else if (operation.kind === 'subscription') {
					const failures = streams.get(operation.key)?.failures ?? 0;
					forget(operation.key);
					streams.set(operation.key, { failures, timer: undefined });
				}
			};

			const results = forward(
				// Resubscriptions skip `track`: they continue a stream rather than start one.
				merge([pipe(operations, onPush(track)), resubscriptions.source])
			);

			return pipe(
				results,
				filter((result) => {
					const { operation } = result;
					const stream = streams.get(operation.key);
					if (operation.kind !== 'subscription' || !stream) return true;

					if (result.hasNext) {
						stream.failures = 0;
						return true;
					}

					if (!isDroppedStream(result) || stream.failures >= maxAttempts) {
						if (stream.failures >= maxAttempts) {
							logger.warn('Gave up resubscribing a live query', {
								operationName: operationNameOf(operation),
								attempts: stream.failures
							});
						}
						streams.delete(operation.key);
						return true;
					}

					const delay = reconnectDelay({ attempt: stream.failures, delaysMs, random });
					stream.failures += 1;
					stream.timer = timers.set(() => {
						stream.timer = undefined;
						if (streams.get(operation.key) === stream) resubscriptions.next(operation);
					}, delay);
					return false;
				})
			);
		};
}

function operationNameOf(operation: Operation) {
	for (const definition of operation.query.definitions) {
		if (definition.kind === 'OperationDefinition') return definition.name?.value;
	}
	return undefined;
}

export const reconnectExchange = createReconnectExchange();
