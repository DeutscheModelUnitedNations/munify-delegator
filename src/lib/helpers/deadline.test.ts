import { describe, expect, test } from 'vitest';
import { deadlineState, formatDeadlineDay } from './deadline';

describe('deadlineState', () => {
	const now = new Date('2027-02-10T12:00:00Z');

	test('is open before the deadline and overdue after it', () => {
		expect(deadlineState({ deadline: new Date('2027-02-15T00:00:00Z'), now })).toBe('open');
		expect(deadlineState({ deadline: new Date('2027-02-01T00:00:00Z'), now })).toBe('overdue');
	});

	test('takes the deadline as the wire sends it', () => {
		expect(deadlineState({ deadline: '2027-02-01T00:00:00.000Z', now })).toBe('overdue');
	});

	test('says nothing without a deadline', () => {
		expect(deadlineState({ deadline: null, now })).toBeUndefined();
	});
});

describe('formatDeadlineDay', () => {
	// 23:30 in Berlin on 8 February is still the 8th there, already the 9th in Tokyo and the 8th in UTC
	const deadline = new Date('2027-02-08T22:30:00Z');

	test('reads the day in the conference time zone, not the browser one', () => {
		expect(formatDeadlineDay({ deadline, timezone: 'Europe/Berlin', locale: 'de' })).toBe(
			'08.02.2027'
		);
		expect(formatDeadlineDay({ deadline, timezone: 'Asia/Tokyo', locale: 'de' })).toBe(
			'09.02.2027'
		);
	});

	test('a deadline at midnight conference time is that day, though it is the day before in UTC', () => {
		const midnight = new Date('2027-02-08T23:00:00Z');
		expect(formatDeadlineDay({ deadline: midnight, timezone: 'Europe/Berlin', locale: 'de' })).toBe(
			'09.02.2027'
		);
	});
});
