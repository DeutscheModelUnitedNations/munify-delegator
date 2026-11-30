import { describe, expect, it } from 'vitest';
import { shownSteps } from './shownSteps';

describe('shownSteps', () => {
	const steps = ['a', 'b', 'c'] as const;

	it('shows the done steps and the open one after them', () => {
		expect(shownSteps({ steps, done: { a: true, b: false, c: true }, last: 'c' })).toEqual({
			open: 'b',
			shown: [
				{ step: 'a', number: 1, done: true },
				{ step: 'b', number: 2, done: false }
			]
		});
	});

	it('keeps the last one open once everything is done', () => {
		expect(shownSteps({ steps, done: { a: true, b: true, c: true }, last: 'c' }).open).toBe('c');
	});
});
