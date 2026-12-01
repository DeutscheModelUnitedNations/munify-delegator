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
