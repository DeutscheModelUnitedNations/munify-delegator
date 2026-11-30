import { describe, expect, test } from 'vitest';
import { flushSync } from 'svelte';
import { createSeatChoice } from './seatChoice.svelte';

describe('createSeatChoice', () => {
	function withChoice(
		run: (state: { counts: number[] }, choice: ReturnType<typeof createSeatChoice>) => void
	) {
		const state = $state({ counts: [1, 2] });
		const cleanup = $effect.root(() => {
			const choice = createSeatChoice(() => state.counts);
			flushSync();
			run(state, choice);
		});
		cleanup();
	}

	test('narrows to the chosen size while some role has it', () => {
		withChoice((state, choice) => {
			choice.choose(2);
			flushSync();
			expect(choice.seats).toBe(2);
		});
	});

	test('forgets a size that vanished, also when a refetch brings it back', () => {
		withChoice((state, choice) => {
			choice.choose(2);
			flushSync();

			state.counts = [1];
			flushSync();
			expect(choice.seats).toBeUndefined();

			state.counts = [1, 2];
			flushSync();
			expect(choice.seats).toBeUndefined();
		});
	});
});
