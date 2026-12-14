import { m } from '#lib/paraglide/messages';
import { getLocale } from '#lib/paraglide/runtime';

/** "until 5 Dec" for a deadline, in the conference's time zone; nothing without one. */
export function deadlineHint({
	deadline,
	timezone
}: {
	deadline: Date | string | null | undefined;
	timezone: string;
}) {
	if (!deadline) return undefined;
	return m.untilDate({
		date: new Date(deadline).toLocaleDateString(getLocale(), {
			timeZone: timezone,
			day: 'numeric',
			month: 'short'
		})
	});
}
