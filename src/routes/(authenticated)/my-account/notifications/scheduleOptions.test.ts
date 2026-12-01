import { describe, expect, it } from 'vitest';
import {
	createSaveTickets,
	cooldownLabel,
	delayLabel,
	digestChannelChange,
	digestChannelOf,
	DIGEST_CHANNELS
} from './scheduleOptions';

describe('digestChannelOf and digestChannelChange', () => {
	it('turn the two switches into one choice and back', () => {
		for (const channel of DIGEST_CHANNELS) {
			expect(digestChannelOf(digestChannelChange(channel))).toBe(channel);
		}
		expect(digestChannelChange('BOTH')).toEqual({ digestEmail: true, digestSlack: true });
	});
});

describe('delayLabel and cooldownLabel', () => {
	it('read minutes below an hour and hours from there', () => {
		expect(delayLabel(0)).not.toBe(delayLabel(15));
		expect(delayLabel(15)).toContain('15');
		expect(cooldownLabel(120)).toContain('2');
		expect(cooldownLabel(0)).not.toBe(delayLabel(0));
	});
});

describe('createSaveTickets', () => {
	it('lets only the newest save of a control put its value back', () => {
		const tickets = createSaveTickets<object>();
		const delay = {};
		const pause = {};
		const first = tickets.take(delay);
		const second = tickets.take(delay);
		const other = tickets.take(pause);
		// the first save fails after the second started: the second's value stays
		expect(tickets.isLatest(delay, first)).toBe(false);
		expect(tickets.isLatest(delay, second)).toBe(true);
		// another control counts on its own
		expect(tickets.isLatest(pause, other)).toBe(true);
	});
});
