import { REMINDER_REPEAT_DAYS } from '#lib/helpers/emailKinds';

/**
 * The rounds of a repeating reminder (application, payment, postal, open issues, survey). Its window of `days` before
 * `date` is cut into rounds of `REMINDER_REPEAT_DAYS`; each round has a log key of its own, so the
 * reminder is owed again once the next round starts. Only the round `now` is in is owed: a round
 * nobody sent (the kind was switched off, it was skipped, the gap held it back) is not owed later,
 * so switching the kind on sends one reminder, not one per missed round.
 */

const DAY = 24 * 60 * 60 * 1000;

/** The round `now` is in: 0 until the window starts (for one sent by hand), then one more each interval. */
export function reminderRound({ now, date, days }: { now: Date; date: Date; days: number }) {
	const start = date.getTime() - days * DAY;
	return Math.max(0, Math.floor((now.getTime() - start) / (REMINDER_REPEAT_DAYS * DAY)));
}

/**
 * A reminder's log key in a round. Round 0 keeps the key the reminder had before it repeated, so
 * one sent before counts as the first round.
 */
export const roundKey = ({ key, round }: { key: string; round: number }) =>
	round === 0 ? key : `${key}#${round}`;

/** `roundKey` for the round `now` is in. */
export const currentRoundKey = ({
	key,
	now,
	date,
	days
}: {
	key: string;
	now: Date;
	date: Date;
	days: number;
}) => roundKey({ key, round: reminderRound({ now, date, days }) });
