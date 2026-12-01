import { describe, expect, test } from 'vitest';
import { HINT_HOLD, describeHint, holdHint, pageInPlace, type HintHold } from './pageCameraHints';

describe('describeHint', () => {
	test('names the covered corner as the person sees it', () => {
		expect(describeHint({ kind: 'covered', where: 'bottomLeft' })).toContain('unten links');
		expect(describeHint({ kind: 'covered' })).toBe('Nicht alle vier Ecken sind zu sehen');
	});

	test('words every hint', () => {
		const kinds = [
			'findPage',
			'dark',
			'nextPage',
			'closer',
			'farther',
			'holdStill',
			'ready'
		] as const;
		for (const kind of [...kinds, 'reading'] as const) {
			expect(describeHint({ kind })).not.toBe('');
		}
	});
});

describe('pageInPlace', () => {
	test('shows the page in place while it is held still or read', () => {
		expect(pageInPlace({ kind: 'holdStill' })).toBe(true);
		expect(pageInPlace({ kind: 'reading' })).toBe(true);
		expect(pageInPlace({ kind: 'closer' })).toBe(false);
	});
});

describe('holdHint', () => {
	const start: HintHold = { shown: { kind: 'holdStill' } };

	test('keeps the hint shown while a new one flickers', () => {
		let hold = holdHint({ hold: start, next: { kind: 'covered' }, at: 0 });
		hold = holdHint({ hold, next: { kind: 'holdStill' }, at: 50 });
		hold = holdHint({ hold, next: { kind: 'covered' }, at: 100 });
		expect(holdHint({ hold, next: { kind: 'covered' }, at: 100 + HINT_HOLD - 1 }).shown).toEqual({
			kind: 'holdStill'
		});
	});

	test('shows a new hint once it held', () => {
		const hold = holdHint({ hold: start, next: { kind: 'closer' }, at: 0 });
		expect(holdHint({ hold, next: { kind: 'closer' }, at: HINT_HOLD }).shown).toEqual({
			kind: 'closer'
		});
	});

	test('tells another covered corner as a new hint', () => {
		const shown: HintHold = { shown: { kind: 'covered', where: 'topLeft' } };
		const hold = holdHint({ hold: shown, next: { kind: 'covered', where: 'topRight' }, at: 0 });
		expect(hold.shown).toEqual({ kind: 'covered', where: 'topLeft' });
	});

	test('shows a photo being taken, the wait and the next page at once', () => {
		for (const kind of ['ready', 'reading', 'nextPage'] as const) {
			expect(holdHint({ hold: start, next: { kind }, at: 0 }).shown).toEqual({ kind });
		}
	});
});
