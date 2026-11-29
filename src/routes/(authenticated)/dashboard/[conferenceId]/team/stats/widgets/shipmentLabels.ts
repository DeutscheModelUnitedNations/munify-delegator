import { m } from '#lib/paraglide/messages';

/** A timeline day (`YYYY-MM-DD`, UTC) as the axis shows it: day and month. */
export function dayLabel(date: string, locale: string) {
	return new Intl.DateTimeFormat(locale, {
		day: '2-digit',
		month: '2-digit',
		timeZone: 'UTC'
	}).format(new Date(`${date}T00:00:00Z`));
}

/** A span of days (`0-2`, `15+`) as the charts show it. */
export function transitBucketLabel(bucket: string) {
	return m.statsDays({ days: bucket.replace('-', '–') });
}
