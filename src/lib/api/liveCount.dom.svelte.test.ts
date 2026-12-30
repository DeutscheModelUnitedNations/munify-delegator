import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { liveCount } from './liveCount';

/** A request as the generated client hands it out: a promise of the number that carries `subscribe`. */
function request(first: number) {
	const listeners = new Set<(value: unknown) => void>();
	return Object.assign(Promise.resolve(first), {
		listeners,
		emit: (value: number) => listeners.forEach((next) => next(value)),
		subscribe(next: (value: unknown) => void) {
			listeners.add(next);
			return () => void listeners.delete(next);
		}
	});
}

describe('liveCount', () => {
	beforeEach(() => void vi.useFakeTimers());
	afterEach(() => void vi.useRealTimers());

	test('follows the count while it is read, and lets go afterwards', async () => {
		const papers = request(3);
		const count = await liveCount(papers);
		expect(count.current).toBe(3);
		expect(papers.listeners.size).toBe(0);

		const seen: number[] = [];
		const stop = $effect.root(() => {
			$effect(() => void seen.push(count.current));
		});
		flushSync();
		papers.emit(3);
		papers.emit(1200);
		vi.runAllTimers();
		flushSync();
		expect(seen).toEqual([3, 1200]);

		stop();
		await vi.runAllTimersAsync();
		expect(papers.listeners.size).toBe(0);
	});

	test('takes a plain number, for whoever may not ask', async () => {
		expect((await liveCount(0)).current).toBe(0);
	});
});
