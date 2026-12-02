import { describe, expect, it } from 'vitest';
import {
	cooledDown,
	DEFAULT_NOTIFICATION_SCHEDULE,
	digestDue,
	localDayAndHour,
	notificationScheduleChangeSchema,
	summaryHasChannel,
	waitedLongEnough
} from './notificationSchedule';

const at = (iso: string) => new Date(iso);

describe('waitedLongEnough', () => {
	it('is due once the delay has passed, right away without one', () => {
		const since = at('2026-12-01T10:00:00Z');
		expect(waitedLongEnough({ since, now: at('2026-12-01T10:14:59Z'), delayMinutes: 15 })).toBe(
			false
		);
		expect(waitedLongEnough({ since, now: at('2026-12-01T10:15:00Z'), delayMinutes: 15 })).toBe(
			true
		);
		expect(waitedLongEnough({ since, now: since, delayMinutes: 0 })).toBe(true);
	});
});

describe('cooledDown', () => {
	it('lets the first notification through, and the next only after the pause', () => {
		const now = at('2026-12-01T12:00:00Z');
		expect(cooledDown({ lastToldAt: null, now, cooldownMinutes: 60 })).toBe(true);
		expect(cooledDown({ lastToldAt: at('2026-12-01T11:30:00Z'), now, cooldownMinutes: 60 })).toBe(
			false
		);
		expect(cooledDown({ lastToldAt: at('2026-12-01T11:00:00Z'), now, cooldownMinutes: 60 })).toBe(
			true
		);
		expect(cooledDown({ lastToldAt: now, now, cooldownMinutes: 0 })).toBe(true);
	});
});

describe('localDayAndHour', () => {
	it('reads German time, in winter and in summer', () => {
		// 23:30 UTC in winter is 0:30 the next day in Berlin
		const winter = localDayAndHour(at('2026-12-01T23:30:00Z'));
		expect(winter.hour).toBe(0);
		expect(winter.day).toBe(localDayAndHour(at('2026-12-02T10:00:00Z')).day);
		expect(localDayAndHour(at('2026-07-01T06:00:00Z')).hour).toBe(8);
	});
});

describe('digestDue', () => {
	const schedule = { digestIntervalDays: 1, digestHour: 8 };

	it('never comes without a summary', () => {
		expect(
			digestDue({
				schedule: { ...schedule, digestIntervalDays: null },
				lastDigestAt: null,
				now: at('2026-12-01T12:00:00Z')
			})
		).toBe(false);
	});

	it('comes first at the next hour of the day', () => {
		// 8:00 in Berlin is 7:00 UTC in winter
		expect(digestDue({ schedule, lastDigestAt: null, now: at('2026-12-01T06:59:00Z') })).toBe(
			false
		);
		expect(digestDue({ schedule, lastDigestAt: null, now: at('2026-12-01T07:00:00Z') })).toBe(true);
	});

	it('comes again after the interval in calendar days, not before the hour', () => {
		const last = at('2026-12-01T07:05:00Z');
		expect(digestDue({ schedule, lastDigestAt: last, now: at('2026-12-01T20:00:00Z') })).toBe(
			false
		);
		expect(digestDue({ schedule, lastDigestAt: last, now: at('2026-12-02T06:30:00Z') })).toBe(
			false
		);
		expect(digestDue({ schedule, lastDigestAt: last, now: at('2026-12-02T07:00:00Z') })).toBe(true);
		const everyThird = { ...schedule, digestIntervalDays: 3 };
		expect(
			digestDue({ schedule: everyThird, lastDigestAt: last, now: at('2026-12-03T09:00:00Z') })
		).toBe(false);
		expect(
			digestDue({ schedule: everyThird, lastDigestAt: last, now: at('2026-12-04T07:00:00Z') })
		).toBe(true);
	});

	it('comes later the same day when the job missed the hour', () => {
		expect(
			digestDue({
				schedule,
				lastDigestAt: at('2026-11-30T07:00:00Z'),
				now: at('2026-12-01T15:00:00Z')
			})
		).toBe(true);
	});
});

describe('notificationScheduleChangeSchema', () => {
	it('takes the offered options and leaves out what is not named', () => {
		expect(
			notificationScheduleChangeSchema.parse({ delayMinutes: 30, digestIntervalDays: null })
		).toEqual({ delayMinutes: 30, digestIntervalDays: null });
	});

	it('refuses what the page does not offer', () => {
		for (const change of [
			{ delayMinutes: 7 },
			{ delayMinutes: 300 },
			{ cooldownMinutes: 45 },
			{ cooldownMinutes: 2880 },
			{ digestIntervalDays: 4 },
			{ digestIntervalDays: 0 },
			{ digestHour: 24 },
			{ digestHour: -1 }
		]) {
			expect(notificationScheduleChangeSchema.safeParse(change).success).toBe(false);
		}
	});
});

describe('summaryHasChannel', () => {
	it('needs mail or Slack', () => {
		expect(summaryHasChannel(DEFAULT_NOTIFICATION_SCHEDULE)).toBe(true);
		expect(
			summaryHasChannel({
				...DEFAULT_NOTIFICATION_SCHEDULE,
				digestEmail: false,
				digestSlack: false
			})
		).toBe(false);
	});
});
