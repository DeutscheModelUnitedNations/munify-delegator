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
		const tickets = createSaveTickets<object, string>();
		const delay = {};
		const pause = {};
		const first = tickets.take({ control: delay, stored: '15' });
		const second = tickets.take({ control: delay, stored: '15' });
		const other = tickets.take({ control: pause, stored: '0' });
		// the first save fails after the second started: the second's value stays
		expect(tickets.revertTo({ control: delay, ticket: first })).toBeUndefined();
		expect(tickets.revertTo({ control: delay, ticket: second })).toBe('15');
		// another control counts on its own
		expect(tickets.revertTo({ control: pause, ticket: other })).toBe('0');
	});

	it('puts back what an overlapping save got stored, not what was read when it started', () => {
		const tickets = createSaveTickets<object, string>();
		const delay = {};
		// stored 15; the user picks 30, then 60 before the 30 is saved: both read 15
		tickets.take({ control: delay, stored: '15' });
		const sixty = tickets.take({ control: delay, stored: '15' });
		// the 30 is saved, the 60 fails: the select goes back to 30
		tickets.confirm({ control: delay, value: '30' });
		expect(tickets.revertTo({ control: delay, ticket: sixty })).toBe('30');
	});

	it('takes what the server holds anew once no save is underway', () => {
		const tickets = createSaveTickets<object, string>();
		const delay = {};
		const first = tickets.take({ control: delay, stored: '15' });
		tickets.confirm({ control: delay, value: '30' });
		// changed in another tab meanwhile: 45 is stored now
		const second = tickets.take({ control: delay, stored: '45' });
		expect(tickets.revertTo({ control: delay, ticket: second })).toBe('45');
		expect(first).toBeLessThan(second);
	});

	it('keeps a confirmed value while the stored one has not caught up yet', () => {
		const tickets = createSaveTickets<object, string>();
		const delay = {};
		// stored 15; the 30 is saved, the 60 starts before the live update brings 30
		tickets.take({ control: delay, stored: '15' });
		tickets.confirm({ control: delay, value: '30' });
		const sixty = tickets.take({ control: delay, stored: '15' });
		expect(tickets.revertTo({ control: delay, ticket: sixty })).toBe('30');
	});

	it('takes a late live update of an older save for its echo, not for news', () => {
		const tickets = createSaveTickets<object, string>();
		const delay = {};
		// 30 and 60 are both saved before the live query reports either; then 30 arrives
		tickets.take({ control: delay, stored: '15' });
		tickets.confirm({ control: delay, value: '30' });
		tickets.take({ control: delay, stored: '15' });
		tickets.confirm({ control: delay, value: '60' });
		const oneTwenty = tickets.take({ control: delay, stored: '30' });
		expect(tickets.revertTo({ control: delay, ticket: oneTwenty })).toBe('60');
		// the 60 arrives too, then another tab stores 45: that is taken over
		tickets.take({ control: delay, stored: '60' });
		const next = tickets.take({ control: delay, stored: '45' });
		expect(tickets.revertTo({ control: delay, ticket: next })).toBe('45');
	});

	it('runs the saves of a control one after another, failed ones too', async () => {
		const tickets = createSaveTickets<object, string>();
		const delay = {};
		const pause = {};
		const order: string[] = [];
		let finishThirty: () => void = () => undefined;
		const thirty = tickets.queue({
			control: delay,
			task: () =>
				new Promise<void>((resolve) => {
					order.push('30 sent');
					finishThirty = () => {
						order.push('30 stored');
						resolve();
					};
				})
		});
		const sixty = tickets.queue({
			control: delay,
			task: async () => {
				order.push('60 sent');
				throw new Error('failed');
			}
		});
		const otherControl = tickets.queue({
			control: pause,
			task: async () => order.push('pause sent')
		});
		await otherControl;
		// the 60 waits for the 30; another control does not
		expect(order).toEqual(['30 sent', 'pause sent']);
		finishThirty();
		await thirty;
		await expect(sixty).rejects.toThrow('failed');
		expect(order).toEqual(['30 sent', 'pause sent', '30 stored', '60 sent']);
		// a failed save does not stop the next one
		await expect(tickets.queue({ control: delay, task: async () => 'ok' })).resolves.toBe('ok');
	});
});
