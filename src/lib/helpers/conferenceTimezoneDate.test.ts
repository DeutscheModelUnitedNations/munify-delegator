import { describe, expect, test } from 'vitest';
import { dateToDatetimeLocal, datetimeLocalToDate } from './conferenceTimezoneDate';

const BERLIN = 'Europe/Berlin';
const instant = (datetimeLocal: string, timezone = BERLIN) =>
	datetimeLocalToDate({ datetimeLocal, timezone }).toISOString();

describe('datetimeLocalToDate', () => {
	test('reads the value as the wall clock of the timezone, in winter and summer', () => {
		expect(instant('2026-02-20T18:30')).toBe('2026-02-20T17:30:00.000Z');
		expect(instant('2026-07-10T09:00')).toBe('2026-07-10T07:00:00.000Z');
		expect(instant('2026-07-10T09:00', 'America/New_York')).toBe('2026-07-10T13:00:00.000Z');
	});

	test('takes the hour skipped when clocks go forward as one hour later', () => {
		expect(instant('2026-03-29T01:59')).toBe('2026-03-29T00:59:00.000Z');
		expect(instant('2026-03-29T02:30')).toBe('2026-03-29T01:30:00.000Z');
		expect(instant('2026-03-29T03:00')).toBe('2026-03-29T01:00:00.000Z');
	});

	test('takes the first of the hour repeated when clocks go back', () => {
		expect(instant('2026-10-25T01:30')).toBe('2026-10-24T23:30:00.000Z');
		expect(instant('2026-10-25T02:30')).toBe('2026-10-25T00:30:00.000Z');
		expect(instant('2026-10-25T03:00')).toBe('2026-10-25T02:00:00.000Z');
	});
});

describe('dateToDatetimeLocal', () => {
	test('is the wall clock of the timezone at the instant', () => {
		const local = (iso: string, timezone = BERLIN) =>
			dateToDatetimeLocal({ date: new Date(iso), timezone });
		expect(local('2026-02-20T17:30:00Z')).toBe('2026-02-20T18:30');
		expect(local('2026-07-10T22:15:00Z')).toBe('2026-07-11T00:15');
		expect(local('2026-10-25T00:30:00Z')).toBe('2026-10-25T02:30');
		expect(local('2026-10-25T01:30:00Z')).toBe('2026-10-25T02:30');
		expect(local('2026-07-10T13:00:00Z', 'America/New_York')).toBe('2026-07-10T09:00');
	});

	test('round-trips with datetimeLocalToDate', () => {
		for (const value of ['2026-01-01T00:00', '2026-03-29T03:00', '2026-12-31T23:59']) {
			const date = datetimeLocalToDate({ datetimeLocal: value, timezone: BERLIN });
			expect(dateToDatetimeLocal({ date, timezone: BERLIN })).toBe(value);
		}
	});
});
