import { describe, expect, test } from 'vitest';
import {
	entryTrackSummary,
	isToday,
	openingTrackOf,
	shownTrackOf,
	todayIndex
} from './calendarDisplay';

describe('isToday', () => {
	const date = new Date('2026-03-02T00:00:00Z');

	test('is only true on the day itself, whatever the hour', () => {
		expect(isToday({ date, timezone: 'UTC', now: new Date('2026-03-02T15:30:00Z') })).toBe(true);
		expect(isToday({ date, timezone: 'UTC', now: new Date('2026-03-07T15:30:00Z') })).toBe(false);
	});

	test('changes at midnight of the timezone', () => {
		const at = (now: string) => isToday({ date, timezone: 'Europe/Berlin', now: new Date(now) });
		expect(at('2026-03-01T22:59:00Z')).toBe(false);
		expect(at('2026-03-01T23:01:00Z')).toBe(true);
		expect(at('2026-03-02T22:59:00Z')).toBe(true);
		expect(at('2026-03-02T23:01:00Z')).toBe(false);
	});
});

describe('todayIndex', () => {
	const days = [
		{ date: new Date('2026-03-01T00:00:00Z') },
		{ date: new Date('2026-03-02T00:00:00Z') }
	];

	test('finds the day matching today in the timezone', () => {
		expect(todayIndex({ days, timezone: 'UTC', now: new Date('2026-03-02T10:00:00Z') })).toBe(1);
	});

	test('judges today in the given timezone', () => {
		expect(
			todayIndex({ days, timezone: 'Asia/Tokyo', now: new Date('2026-03-01T20:00:00Z') })
		).toBe(1);
	});

	test('falls back to the first day', () => {
		expect(todayIndex({ days, timezone: 'UTC', now: new Date('2030-01-01T00:00:00Z') })).toBe(0);
	});
});

describe('entryTrackSummary', () => {
	const day = {
		tracks: [
			{ id: 'a', name: 'A', description: 'first', sortOrder: 0 },
			{ id: 'b', name: 'B', description: null, sortOrder: 1 }
		]
	};

	test('is null without a selection', () => {
		expect(entryTrackSummary({ day: null, entry: null })).toBeNull();
		expect(entryTrackSummary({ day, entry: { tracks: [] } })).toBeNull();
	});

	test('is the single track of the entry', () => {
		expect(entryTrackSummary({ day, entry: { tracks: [{ id: 'b' }] } })).toEqual(day.tracks[1]);
	});

	test('joins several track names', () => {
		expect(entryTrackSummary({ day, entry: { tracks: [{ id: 'a' }, { id: 'b' }] } })).toEqual({
			name: 'A, B',
			description: null
		});
	});
});

describe('shownTrackOf', () => {
	const day = (...ids: string[]) => ({ tracks: ids.map((id) => ({ id })) });

	test('keeps the chosen track on every day that has it', () => {
		expect(shownTrackOf({ day: day('ga', 'sc'), chosen: 'sc', ownTrackIds: ['ga'] })).toBe('sc');
	});

	test('all tracks stay all tracks on every day', () => {
		expect(shownTrackOf({ day: day('ga'), chosen: null, ownTrackIds: ['ga'] })).toBeNull();
	});

	test('falls back to the own track of a day without the chosen one, else all', () => {
		expect(shownTrackOf({ day: day('ga'), chosen: 'sc', ownTrackIds: ['ga'] })).toBe('ga');
		expect(shownTrackOf({ day: day('hr'), chosen: 'sc', ownTrackIds: ['ga'] })).toBeNull();
	});
});

describe('openingTrackOf', () => {
	test('is the first own track any day has, else all', () => {
		const days = [{ tracks: [{ id: 'ga' }] }, { tracks: [{ id: 'sc' }] }];
		expect(openingTrackOf({ days, ownTrackIds: ['hr', 'sc'] })).toBe('sc');
		expect(openingTrackOf({ days, ownTrackIds: ['hr'] })).toBeNull();
	});
});
