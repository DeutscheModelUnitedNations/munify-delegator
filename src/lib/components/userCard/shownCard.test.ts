import { describe, expect, test } from 'vitest';
import { keepShownCard } from './shownCard';

describe('keepShownCard', () => {
	test('shows nothing before a card was opened', () => {
		expect(keepShownCard({ last: null, userId: null, conferenceId: 'c1' })).toBeNull();
		expect(keepShownCard({ last: null, userId: 'u1', conferenceId: null })).toBeNull();
	});

	test('shows the card the URL names', () => {
		expect(keepShownCard({ last: null, userId: 'u1', conferenceId: 'c1' })).toEqual({
			userId: 'u1',
			conferenceId: 'c1'
		});
	});

	test('keeps the last card while the drawer closes', () => {
		const last = { userId: 'u1', conferenceId: 'c1' };
		expect(keepShownCard({ last, userId: null, conferenceId: 'c1' })).toBe(last);
		expect(keepShownCard({ last, userId: 'u1', conferenceId: null })).toBe(last);
	});

	test('keeps the same object for the same card', () => {
		const last = { userId: 'u1', conferenceId: 'c1' };
		expect(keepShownCard({ last, userId: 'u1', conferenceId: 'c1' })).toBe(last);
	});

	test('switches to another person', () => {
		const last = { userId: 'u1', conferenceId: 'c1' };
		expect(keepShownCard({ last, userId: 'u2', conferenceId: 'c1' })).toEqual({
			userId: 'u2',
			conferenceId: 'c1'
		});
	});
});
