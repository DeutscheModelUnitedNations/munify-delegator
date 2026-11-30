import { tzOffset } from '@date-fns/tz';
import { getLocale } from '#lib/paraglide/runtime';

// No TZDate here: it subclasses Date, and a replaced Date (Playwright's clock) returns plain dates
// from `new`, so a TZDate silently falls back to the machine's timezone.

/**
 * The instant a datetime-local value (e.g. "2026-02-20T18:00") names in `timezone`, not in the
 * browser's timezone as `new Date(value)` would. In the hour repeated when clocks go back it is the
 * first of the two (as RFC 5545 and Temporal); in the hour skipped when they go forward, one hour
 * later.
 */
export function datetimeLocalToDate({
	datetimeLocal,
	timezone
}: {
	datetimeLocal: string;
	timezone: string;
}): Date {
	const [year, month, day, hours, minutes] = datetimeLocal.split(/[-T:]/).map(Number);
	const wallClock = Date.UTC(year, month - 1, day, hours, minutes);
	const instantWith = (offset: number) => wallClock - offset * MINUTE;
	const offsetBefore = tzOffset(timezone, new Date(wallClock - DAY));
	const offsetAfter = tzOffset(timezone, new Date(wallClock + DAY));
	const candidates = [offsetBefore, offsetAfter]
		.filter((offset) => tzOffset(timezone, new Date(instantWith(offset))) === offset)
		.map(instantWith);
	// none in the skipped hour: read with the offset before the change, it lands one hour later
	return new Date(candidates.length ? Math.min(...candidates) : instantWith(offsetBefore));
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** The datetime-local value (e.g. "2026-02-20T18:00") of the wall clock in `timezone` at `date`. */
export function dateToDatetimeLocal({ date, timezone }: { date: Date; timezone: string }): string {
	return new Date(date.getTime() + tzOffset(timezone, date) * MINUTE).toISOString().slice(0, 16);
}

/**
 * Formats a Date for display in the conference timezone.
 */
export function formatInTimezone({ date, timezone }: { date: Date; timezone: string }): string {
	return date.toLocaleString(getLocale(), {
		timeZone: timezone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		timeZoneName: 'short'
	});
}
