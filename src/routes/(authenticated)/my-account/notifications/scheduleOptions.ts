import { m } from '#lib/paraglide/messages';

/** How the summary reaches somebody, as the settings page offers it. */
export const DIGEST_CHANNELS = ['EMAIL', 'SLACK', 'BOTH'] as const;
export type DigestChannel = (typeof DIGEST_CHANNELS)[number];

/** The stored pair of switches as one choice. */
export function digestChannelOf(schedule: { digestEmail: boolean; digestSlack: boolean }) {
	if (schedule.digestEmail && schedule.digestSlack) return 'BOTH';
	return schedule.digestSlack ? 'SLACK' : 'EMAIL';
}

/** The change storing a choice. */
export const digestChannelChange = (channel: DigestChannel) => ({
	digestEmail: channel !== 'SLACK',
	digestSlack: channel !== 'EMAIL'
});

/** How a duration in minutes reads: minutes below an hour, hours from there. */
function duration(minutes: number) {
	return minutes < 60
		? m.notificationsMinutes({ minutes })
		: m.notificationsHours({ hours: minutes / 60 });
}

/** An option of the delay. */
export const delayLabel = (minutes: number) =>
	minutes === 0 ? m.notificationsDelayNone() : duration(minutes);

/** An option of the pause. */
export const cooldownLabel = (minutes: number) =>
	minutes === 0 ? m.notificationsCooldownNone() : duration(minutes);

/**
 * Numbers the saves of each control, so a save that fails late knows whether a newer one of the
 * same control started after it: then it must not put back the old value over the newer one. It
 * also keeps the value the server last confirmed per control, which a failed save puts back: the
 * value read when a save started can be older than one an overlapping save got stored.
 */
export function createSaveTickets<K extends object, V>() {
	const latest = new WeakMap<K, number>();
	const confirmed = new WeakMap<K, V>();
	const pending = new WeakMap<K, number>();
	const settle = (control: K) => pending.set(control, Math.max(0, (pending.get(control) ?? 1) - 1));
	return {
		/**
		 * A new save of `control`, whose stored value reads `stored`: its ticket. With no other save
		 * of it underway, `stored` is what the server holds (changes from elsewhere included).
		 * Every save ends in `confirm` or `revertTo`.
		 */
		take({ control, stored }: { control: K; stored: V }) {
			if (!pending.get(control)) confirmed.set(control, stored);
			pending.set(control, (pending.get(control) ?? 0) + 1);
			const ticket = (latest.get(control) ?? 0) + 1;
			latest.set(control, ticket);
			return ticket;
		},
		/** The server stored `value` for `control`. */
		confirm({ control, value }: { control: K; value: V }) {
			settle(control);
			confirmed.set(control, value);
		},
		/**
		 * After a failed save: the value to put back, the last confirmed one, or `undefined` when a
		 * newer save of `control` started after `ticket` and must not be overwritten.
		 */
		revertTo({ control, ticket }: { control: K; ticket: number }) {
			settle(control);
			return latest.get(control) === ticket ? confirmed.get(control) : undefined;
		}
	};
}
