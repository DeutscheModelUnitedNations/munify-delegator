import { describe, expect, it } from 'vitest';
import {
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
