import { describe, expect, test } from 'vitest';
import { deadlineState } from './deadline';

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
