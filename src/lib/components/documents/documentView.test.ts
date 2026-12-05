import { describe, expect, it } from 'vitest';
import { showsIn, stringAttr } from './documentView';

describe('showsIn', () => {
	const state = {
		facts: { minor: true, participation: 'DELEGATE' as const },
		answers: {},
		issues: [],
		disabled: false,
		onAnswer: () => undefined
	};

	it('evaluates a condition against the person, and shows without one', () => {
		expect(showsIn({ state, condition: undefined })).toBe(true);
		expect(showsIn({ state, condition: { minor: true } })).toBe(true);
		expect(
			showsIn({
				state: { ...state, facts: { ...state.facts, minor: false } },
				condition: { minor: true }
			})
		).toBe(false);
	});
});

describe('stringAttr', () => {
	it('answers strings only', () => {
		expect(stringAttr('a')).toBe('a');
		expect(stringAttr(3)).toBe('');
	});
});
