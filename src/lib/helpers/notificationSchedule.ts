import { z } from 'zod';
import { m } from '#lib/paraglide/messages';

/**
 * When a team member is told (`notificationSchedule`): how long a message or a submitted paper
 * waits before they hear of it, the least time between two notifications about the same inbox,
 * group or committee's papers, and the summary of what waits. The settings page offers the
 * options below; the API refuses anything else; the mails, Slack messages and the summary ask the
 * functions here whether something is due.
 */

/** Minutes something waits before it is told: read meanwhile, and nobody tells. */
export const DELAY_OPTIONS = [0, 5, 10, 15, 30, 60, 120, 240] as const;
/** Minutes after a notification before the next about the same inbox, group or papers; 0 for none. */
export const COOLDOWN_OPTIONS = [0, 30, 60, 120, 240, 480, 1440] as const;
/** Days between two summaries. */
export const DIGEST_INTERVAL_OPTIONS = [1, 2, 3] as const;
/** The summary's hours are German time: the conferences are. */
const DIGEST_TIME_ZONE = 'Europe/Berlin';

export interface NotificationScheduleSettings {
	delayMinutes: number;
	cooldownMinutes: number;
	/** Null: no summary. */
	digestIntervalDays: number | null;
	/** The full hour (0-23, German time) the summary comes at. */
	digestHour: number;
	digestEmail: boolean;
	digestSlack: boolean;
}

/** What holds without a stored row: told after 15 minutes, no pause, a daily summary at 8 by mail. */
export const DEFAULT_NOTIFICATION_SCHEDULE: NotificationScheduleSettings = {
	delayMinutes: 15,
	cooldownMinutes: 0,
	digestIntervalDays: 1,
	digestHour: 8,
	digestEmail: true,
	digestSlack: false
};

const oneOf = (options: readonly number[]) =>
	z
		.number()
		.int()
		.refine((value) => options.includes(value), {
			error: () => m.notificationScheduleOptionInvalid()
		});

/** The settings a change may name; what it leaves out stays. */
export const notificationScheduleChangeSchema = z.looseObject({
	delayMinutes: oneOf(DELAY_OPTIONS).nullish(),
	cooldownMinutes: oneOf(COOLDOWN_OPTIONS).nullish(),
	digestIntervalDays: oneOf(DIGEST_INTERVAL_OPTIONS).nullish(),
	digestHour: z
		.number()
		.int()
		.min(0, { error: () => m.notificationScheduleOptionInvalid() })
		.max(23, { error: () => m.notificationScheduleOptionInvalid() })
		.nullish(),
	digestEmail: z.boolean().nullish(),
	digestSlack: z.boolean().nullish()
});

/** Whether the settings after a change still reach somebody: the summary needs a channel. */
export const summaryHasChannel = (schedule: NotificationScheduleSettings) =>
	schedule.digestEmail || schedule.digestSlack;

const MINUTE = 60_000;

/** Whether something written at `since` has waited the member's delay by `now`. */
export const waitedLongEnough = ({
	since,
	now,
	delayMinutes
}: {
	since: Date;
	now: Date;
	delayMinutes: number;
}) => now.getTime() - since.getTime() >= delayMinutes * MINUTE;

/** Whether the pause after the last notification (`lastToldAt`, none yet: null) is over by `now`. */
export const cooledDown = ({
	lastToldAt,
	now,
	cooldownMinutes
}: {
	lastToldAt: Date | null;
	now: Date;
	cooldownMinutes: number;
}) => lastToldAt === null || now.getTime() - lastToldAt.getTime() >= cooldownMinutes * MINUTE;

const localParts = new Intl.DateTimeFormat('en-CA', {
	timeZone: DIGEST_TIME_ZONE,
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
	hour: '2-digit',
	hourCycle: 'h23'
});

/** A moment as German time: the calendar day (days since 1970) and the hour. */
export function localDayAndHour(date: Date) {
	const parts = Object.fromEntries(
		localParts.formatToParts(date).map((part) => [part.type, part.value])
	);
	const day = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / 86_400_000;
	return { day, hour: Number(parts.hour) };
}

/**
 * Whether a member's summary is due at `now`: they want one, it is their hour or later (German
 * time), and the last one was `digestIntervalDays` calendar days ago or longer. The first one comes
 * at the next such hour.
 */
export function digestDue({
	schedule,
	lastDigestAt,
	now
}: {
	schedule: Pick<NotificationScheduleSettings, 'digestIntervalDays' | 'digestHour'>;
	lastDigestAt: Date | null;
	now: Date;
}) {
	if (schedule.digestIntervalDays === null) return false;
	const today = localDayAndHour(now);
	if (today.hour < schedule.digestHour) return false;
	if (lastDigestAt === null) return true;
	return today.day - localDayAndHour(lastDigestAt).day >= schedule.digestIntervalDays;
}
