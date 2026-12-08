/** The steps from days down to minutes; anything shorter reads as "this minute". */
const STEPS: readonly { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] = [
	{ unit: 'day', seconds: 86_400 },
	{ unit: 'hour', seconds: 3_600 },
	{ unit: 'minute', seconds: 60 }
];

/**
 * How long ago something happened, in the largest whole unit that fits ("2 hours ago",
 * "yesterday", "this minute"), as the locale words it. A time ahead of `now` (a clock that runs
 * ahead) reads as just now.
 */
export function timeAgo({
	since,
	now = new Date(),
	locale,
	style = 'long'
}: {
	since: Date;
	now?: Date;
	locale: string;
	style?: Intl.RelativeTimeFormatStyle;
}): string {
	const seconds = Math.max(0, Math.round((now.getTime() - since.getTime()) / 1000));
	const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style });
	const step = STEPS.find((candidate) => seconds >= candidate.seconds);
	return step
		? format.format(-Math.floor(seconds / step.seconds), step.unit)
		: format.format(0, 'minute');
}
