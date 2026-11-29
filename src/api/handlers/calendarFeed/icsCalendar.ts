import ical, { ICalCalendarMethod, type ICalLocation } from 'ical-generator';
import { datetimeLocalToDate } from '#lib/helpers/conferenceTimezoneDate';

/** A schedule as an iCalendar file (RFC 5545), for calendar apps to import or subscribe to. */

export interface IcsEvent {
	id: string;
	name: string;
	description?: string | null;
	/** Wall-clock times in the conference's timezone, stored as if they were UTC (like the schedule). */
	startTime: Date;
	endTime: Date;
	room?: string | null;
	place?: {
		name: string;
		address?: string | null;
		latitude?: number | null;
		longitude?: number | null;
	} | null;
	/** A real instant. */
	updatedAt: Date;
}

/** A schedule time (wall clock stored as UTC) as the instant it is in `timezone`. */
export function instantOfWallClock({ wallClock, timezone }: { wallClock: Date; timezone: string }) {
	return datetimeLocalToDate({ datetimeLocal: wallClock.toISOString().slice(0, 16), timezone });
}

/** Where an event is: place and room as the title, the place's address and coordinates. */
function locationOf(event: IcsEvent): ICalLocation | null {
	const title = [event.place?.name, event.room].filter((part): part is string => !!part).join(', ');
	if (!title) return null;
	const latitude = event.place?.latitude;
	const longitude = event.place?.longitude;
	return {
		title,
		address: event.place?.address ?? undefined,
		geo: latitude != null && longitude != null ? { lat: latitude, lon: longitude } : undefined
	};
}

/**
 * The calendar file: one event per entry, in UTC so every app shows them in its own timezone (the
 * calendar names no timezone: ical-generator would then write floating local times). `host` makes
 * the event UIDs globally unique; they stay the same across downloads, so a subscribed calendar
 * updates its events in place.
 */
export function icsCalendar({
	name,
	timezone,
	events,
	host,
	now = new Date()
}: {
	name: string;
	timezone: string;
	events: readonly IcsEvent[];
	host: string;
	now?: Date;
}) {
	const calendar = ical({
		name,
		prodId: { company: 'MUNify', product: 'DELEGATOR', language: 'EN' },
		method: ICalCalendarMethod.PUBLISH,
		// a hint only: Google Calendar refreshes on its own schedule (hours)
		ttl: 60 * 60
	});
	for (const event of events) {
		calendar.createEvent({
			id: `${event.id}@${host}`,
			stamp: now,
			lastModified: event.updatedAt,
			start: instantOfWallClock({ wallClock: event.startTime, timezone }),
			end: instantOfWallClock({ wallClock: event.endTime, timezone }),
			summary: event.name,
			description: event.description ?? null,
			location: locationOf(event)
		});
	}
	// RFC 5545 ends every content line with CRLF, the last one too; ical-generator leaves it out
	return `${calendar.toString()}\r\n`;
}
