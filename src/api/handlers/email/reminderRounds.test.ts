import { describe, expect, test } from 'vitest';
import { reminderRound, roundKey } from './reminderRounds';

const DAY = 24 * 60 * 60 * 1000;
const date = new Date('2026-12-20T00:00:00Z');
const at = (daysBefore: number) => new Date(date.getTime() - daysBefore * DAY);

describe('reminderRound', () => {
	test('starts at the window and counts one more every three days', () => {
		expect(reminderRound({ now: at(14), date, days: 14 })).toBe(0);
		expect(reminderRound({ now: at(11.5), date, days: 14 })).toBe(0);
		expect(reminderRound({ now: at(11), date, days: 14 })).toBe(1);
		expect(reminderRound({ now: at(1), date, days: 14 })).toBe(4);
	});

	test('is the first round before the window, for a reminder sent by hand', () => {
		expect(reminderRound({ now: at(40), date, days: 14 })).toBe(0);
	});
});

describe('roundKey', () => {
	test('keeps the plain key for the first round', () => {
		expect(roundKey({ key: '2026-12-20', round: 0 })).toBe('2026-12-20');
		expect(roundKey({ key: '2026-12-20', round: 2 })).toBe('2026-12-20#2');
	});
});
