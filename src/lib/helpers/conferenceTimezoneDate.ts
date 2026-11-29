import { TZDate } from '@date-fns/tz';
import { format } from 'date-fns';
import { getLocale } from '#lib/paraglide/runtime';
/** A datetime-local input value (`2026-02-20T18:00`): a wall-clock time without a timezone. */
const DATETIME_LOCAL = "yyyy-MM-dd'T'HH:mm";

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
	return new Date(new TZDate(year, month - 1, day, hours, minutes, timezone).getTime());
}

/** The datetime-local value (e.g. "2026-02-20T18:00") of the wall clock in `timezone` at `date`. */
export function dateToDatetimeLocal({ date, timezone }: { date: Date; timezone: string }): string {
	return format(new TZDate(date.getTime(), timezone), DATETIME_LOCAL);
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
