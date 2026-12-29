/** How long somebody who scanned the counter's QR code is suggested to the team: a queue's length. */
export const NAMETAG_OPENING_VALID_MS = 10 * 60 * 1000;

/** How many of them the search suggests, the latest first: two lines of names. */
export const NAMETAG_SUGGESTIONS_SHOWN = 5;

const MINUTE = 60_000;

/** The openings still worth suggesting at `now`. */
export function validOpenings<O extends { openedAt: Date }>({
	openings,
	now
}: {
	openings: readonly O[];
	now: number;
}) {
	return openings.filter(({ openedAt }) => now - openedAt.getTime() < NAMETAG_OPENING_VALID_MS);
}

/** The whole minutes since then, as short as it gets ("0 Min."); 0 also for a clock running behind. */
export function minutesSince({
	openedAt,
	now,
	locale
}: {
	openedAt: Date;
	now: number;
	locale: string;
}) {
	const minutes = Math.max(0, Math.floor((now - openedAt.getTime()) / MINUTE));
	return new Intl.NumberFormat(locale, {
		style: 'unit',
		unit: 'minute',
		unitDisplay: 'short'
	}).format(minutes);
}
