/** Whether a deadline (payment, postal registration) lies ahead or has passed; `undefined` without one. */
export function deadlineState({
	deadline,
	now
}: {
	deadline: Date | string | null | undefined;
	now: Date;
}): 'open' | 'overdue' | undefined {
	if (!deadline) return undefined;
	return new Date(deadline).getTime() < now.getTime() ? 'overdue' : 'open';
}

/**
 * The day of a deadline as the conference's time zone has it ("08.02.2027"), so every participant
 * reads the same day wherever their browser is.
 */
export function formatDeadlineDay({
	deadline,
	timezone,
	locale
}: {
	deadline: Date | string;
	timezone: string;
	locale: string;
}): string {
	return new Date(deadline).toLocaleDateString(locale, { dateStyle: 'medium', timeZone: timezone });
}

/** A deadline's day in the conference's time zone, split for a calendar sheet. */
export function deadlineSheet({
	deadline,
	timezone,
	locale
}: {
	deadline: Date | string;
	timezone: string;
	locale: string;
}) {
	const parts = new Intl.DateTimeFormat(locale, {
		timeZone: timezone,
		day: 'numeric',
		month: 'long',
		weekday: 'long',
		year: 'numeric'
	}).formatToParts(new Date(deadline));
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		parts.find((candidate) => candidate.type === type)?.value ?? '';
	return { day: part('day'), month: part('month'), weekday: part('weekday'), year: part('year') };
}

/** The calendar day (`YYYY-MM-DD`) a moment falls on in a time zone. */
const dayIn = ({ at, timezone }: { at: Date | string; timezone: string }) =>
	new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(at));

/**
 * Whole calendar days from today to the deadline's day, both read in the conference's time zone:
 * 0 on the day itself, negative once it passed.
 */
export function daysUntilDeadline({
	deadline,
	now,
	timezone
}: {
	deadline: Date | string;
	now: Date;
	timezone: string;
}): number {
	const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
	return Math.round(
		(utc(dayIn({ at: deadline, timezone })) - utc(dayIn({ at: now, timezone }))) / 86_400_000
	);
}
