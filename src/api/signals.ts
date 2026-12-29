import type { Redis } from 'ioredis';
import { logger } from '#lib/logger';
import { isShuttingDown } from './services/shutdown';

/**
 * Signals between the instances of the app: `publish` reaches every listener in this process at
 * once, and the other instances over Redis when there is one. Rumble shares its own changes of
 * tables itself (`redisPubSub`); these are the app's signals beside them.
 */
export function createSignals<Topics extends Record<string, object>>({
	publisher,
	subscriber,
	channel
}: {
	publisher?: Redis;
	subscriber?: Redis;
	channel: string;
}) {
	type Topic = keyof Topics & string;
	type Listener = (payload: Topics[Topic]) => void;

	const instance = crypto.randomUUID();
	const listeners = new Map<string, Set<Listener>>();

	const deliver = ({ topic, payload }: { topic: string; payload: Topics[Topic] }) => {
		for (const listener of [...(listeners.get(topic) ?? [])]) listener(payload);
	};

	const failed = (what: string) => (error: unknown) => {
		if (!isShuttingDown()) logger.warn(`Redis ${what} failed`, error);
	};

	if (subscriber) {
		subscriber.on('message', (receivedOn: string, message: string) => {
			if (receivedOn !== channel) return;
			const { from, topic, payload } = JSON.parse(message);
			if (from !== instance) deliver({ topic, payload });
		});
		subscriber.subscribe(channel).catch(failed('subscribe'));
	}

	function publish<K extends Topic>(topic: K, payload: Topics[K]) {
		deliver({ topic, payload });
		publisher
			?.publish(channel, JSON.stringify({ from: instance, topic, payload }))
			.catch(failed('publish'));
	}

	/** Calls `listener` for each signal; answers the function that stops it. */
	function listen<K extends Topic>(topic: K, listener: (payload: Topics[K]) => void) {
		const heard: Listener = (payload) => listener(payload as Topics[K]);
		const set = listeners.get(topic) ?? new Set();
		listeners.set(topic, set.add(heard));
		return () => {
			set.delete(heard);
		};
	}

	/** The signals as a stream, heard from the call on; `return()` stops listening. */
	function subscribe<K extends Topic>(topic: K): AsyncIterableIterator<Topics[K]> {
		const waiting: Topics[K][] = [];
		let wake: (() => void) | undefined;
		let ended = false;
		const stop = listen(topic, (payload) => {
			waiting.push(payload);
			wake?.();
		});
		const end = () => {
			ended = true;
			stop();
			wake?.();
		};
		return {
			[Symbol.asyncIterator]() {
				return this;
			},
			async next() {
				while (!ended && waiting.length === 0) {
					await new Promise<void>((resolve) => (wake = resolve));
				}
				const value = waiting.shift();
				return value === undefined || ended ? { done: true, value: undefined } : { value };
			},
			async return() {
				end();
				return { done: true, value: undefined };
			}
		};
	}

	return { publish, listen, subscribe };
}
