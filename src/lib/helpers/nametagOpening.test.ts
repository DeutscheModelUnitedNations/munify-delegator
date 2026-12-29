import { describe, expect, test } from 'vitest';
import { NAMETAG_OPENING_VALID_MS, minutesSince, validOpenings } from './nametagOpening';

const NOW = Date.UTC(2026, 10, 8, 9, 0, 0);
const before = (ms: number) => ({ openedAt: new Date(NOW - ms) });

describe('validOpenings', () => {
	test('drops what is no longer valid and keeps the order', () => {
		const fresh = before(1000);
		const older = before(NAMETAG_OPENING_VALID_MS - 1);
		const expired = before(NAMETAG_OPENING_VALID_MS);
		expect(validOpenings({ openings: [fresh, older, expired], now: NOW })).toEqual([fresh, older]);
	});
});

describe('minutesSince', () => {
	const since = (ms: number) => minutesSince({ ...before(ms), now: NOW, locale: 'de' });

	test('is 0 within the first minute, also with a clock running behind', () => {
		expect(since(59_000)).toBe('0 Min.');
		expect(since(-90_000)).toBe('0 Min.');
	});

	test('counts whole minutes after that', () => {
		expect(since(60_000)).toBe('1 Min.');
		expect(since(3 * 60_000 + 59_000)).toBe('3 Min.');
	});
});
