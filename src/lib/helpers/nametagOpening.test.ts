import { describe, expect, test } from 'vitest';
import { NAMETAG_OPENING_VALID_MS, openedAgo, validOpenings } from './nametagOpening';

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

describe('openedAgo', () => {
	const ago = (ms: number) =>
		openedAgo({ ...before(ms), now: NOW, locale: 'de', justNow: 'gerade eben' });

	test('is just now within the first minute, also with a clock running behind', () => {
		expect(ago(59_000)).toBe('gerade eben');
		expect(ago(-30_000)).toBe('gerade eben');
	});

	test('counts whole minutes after that', () => {
		expect(ago(60_000)).toBe('vor 1 Min.');
		expect(ago(3 * 60_000 + 59_000)).toBe('vor 3 Min.');
	});
});
