import { describe, expect, test } from 'vitest';
import { timeAgo } from './timeAgo';

describe('timeAgo', () => {
	const now = new Date('2026-11-12T23:20:00Z');
	const ago = (since: string, style?: Intl.RelativeTimeFormatStyle) =>
		timeAgo({ since: new Date(since), now, locale: 'en', style });

	test('takes the largest unit that fits', () => {
		expect(ago('2026-11-12T21:20:00Z', 'short')).toBe('2 hr. ago');
		expect(ago('2026-11-12T23:08:00Z', 'short')).toBe('12 min. ago');
		expect(ago('2026-11-10T23:00:00Z')).toBe('2 days ago');
		expect(ago('2026-11-11T23:00:00Z')).toBe('yesterday');
		expect(ago('2026-11-12T20:20:00Z')).toBe('3 hours ago');
	});

	test('just now, also for a clock that runs ahead', () => {
		expect(ago('2026-11-12T23:19:50Z')).toBe('this minute');
		expect(ago('2026-11-12T23:25:00Z')).toBe('this minute');
	});

	test('in the reader’s language', () => {
		expect(timeAgo({ since: new Date('2026-11-12T23:15:00Z'), now, locale: 'de' })).toBe(
			'vor 5 Minuten'
		);
	});
});
