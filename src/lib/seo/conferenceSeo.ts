import { m } from '#lib/paraglide/messages';
import { getLocale } from '#lib/paraglide/runtime';
import type { PublicConference } from './seo';

/**
 * Search engines show this as one line: the conferences take place in Germany, so their dates are
 * the German ones wherever the server runs.
 */
const day = (date: Date) =>
	date.toLocaleDateString(getLocale(), {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'Europe/Berlin'
	});

/** The states in which a conference is public (`publicConference` in `authHelper/rules.ts`). */
const PUBLIC_STATES = new Set(['PARTICIPANT_REGISTRATION', 'PREPARATION']);

/** Whether a conference's public page should be indexed: only while anyone may read it. */
export function isIndexableConference(conference: Pick<PublicConference, 'state'>): boolean {
	return PUBLIC_STATES.has(conference.state);
}

/** The meta description of a conference's public page: dates, place and deadline. */
export function conferenceDescription(conference: PublicConference): string {
	return m.seoConferenceDescription({
		title: conference.longTitle || conference.title,
		start: day(conference.startConference),
		end: day(conference.endConference),
		location: conference.location ? m.seoConferenceLocation({ location: conference.location }) : '',
		deadline: day(conference.applicationDeadline)
	});
}
