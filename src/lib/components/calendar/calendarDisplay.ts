import { wallClockNow } from './calendarNow';
import type { CalendarDay, CalendarEntry } from './calendarTypes';

/** The calendar date `now` falls on in `timezone`, as UTC-midnight milliseconds. */
function calendarDayIn({ timezone, now }: { timezone: string; now: Date }) {
	const DAY = 24 * 60 * 60 * 1000;
	return Math.floor(wallClockNow({ timezone, now }) / DAY) * DAY;
}

/** Whether `now` falls on the calendar day `date` in `timezone`. */
export function isToday({
	date,
	timezone,
	now = new Date()
}: {
	date: Date;
	timezone: string;
	now?: Date;
}) {
	const day = new Date(date);
	return (
		Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate()) ===
		calendarDayIn({ timezone, now })
	);
}

/** The index of today's day in `days` (judged in `timezone`), or 0 when none is today. */
export function todayIndex({
	days,
	timezone,
	now = new Date()
}: {
	days: readonly Pick<CalendarDay, 'date'>[];
	timezone: string;
	now?: Date;
}) {
	const index = days.findIndex(({ date }) => isToday({ date, timezone, now }));
	return Math.max(index, 0);
}

/**
 * The track an entry's drawer names: the single track the entry has on the day, or its tracks
 * joined by name when it spans several.
 */
export function entryTrackSummary({
	day,
	entry
}: {
	day: Pick<CalendarDay, 'tracks'> | null;
	entry: Pick<CalendarEntry, 'tracks'> | null;
}) {
	const tracks = (day?.tracks ?? []).filter((track) =>
		entry?.tracks.some((t) => t.id === track.id)
	);
	if (tracks.length <= 1) return tracks[0] ?? null;
	return { name: tracks.map((t) => t.name).join(', '), description: null };
}

/** What the track choice reads of a day: the ids of its tracks. */
type DayTracks = { tracks: readonly { id: string }[] };

/**
 * The track a day is filtered to: the chosen one, kept across days, where the day has it; else the
 * person's own track of that day; else all of them (`null`). Choosing a day never changes the
 * chosen track, so going back to a day that has it shows it again.
 */
export function shownTrackOf({
	day,
	chosen,
	ownTrackIds
}: {
	day: DayTracks | undefined;
	chosen: string | null;
	ownTrackIds: readonly string[];
}): string | null {
	const has = (trackId: string) => day?.tracks.some((track) => track.id === trackId) ?? false;
	if (chosen === null) return null;
	if (has(chosen)) return chosen;
	return ownTrackIds.find(has) ?? null;
}

/** The track chosen at first: the person's own, the first of them any day has. */
export function openingTrackOf({
	days,
	ownTrackIds
}: {
	days: readonly DayTracks[];
	ownTrackIds: readonly string[];
}): string | null {
	return (
		ownTrackIds.find((trackId) =>
			days.some((day) => day.tracks.some((track) => track.id === trackId))
		) ?? null
	);
}
