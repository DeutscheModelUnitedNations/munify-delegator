/** How long somebody who scanned the counter's QR code is suggested to the team: a queue's length. */
export const NAMETAG_OPENING_VALID_MS = 15 * 60 * 1000;

/** How many of them the search suggests, the latest first: a short queue at a glance. */
export const NAMETAG_SUGGESTIONS_SHOWN = 7;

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

/** How long ago it was, in minutes ("vor 3 Min."); `justNow` in the first (or a clock ahead). */
export function openedAgo({
	openedAt,
	now,
	locale,
	justNow
}: {
	openedAt: Date;
	now: number;
	locale: string;
	justNow: string;
}) {
	const minutes = Math.floor((now - openedAt.getTime()) / MINUTE);
	if (minutes < 1) return justNow;
	return new Intl.RelativeTimeFormat(locale, { style: 'short' }).format(-minutes, 'minute');
}
