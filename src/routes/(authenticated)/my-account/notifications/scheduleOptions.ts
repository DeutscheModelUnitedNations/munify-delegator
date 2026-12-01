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
 * same control started after it: then it must not put back the old value over the newer one.
 */
export function createSaveTickets<K extends object>() {
	const latest = new WeakMap<K, number>();
	return {
		/** A new save of `control`: its ticket. */
		take(control: K) {
			const ticket = (latest.get(control) ?? 0) + 1;
			latest.set(control, ticket);
			return ticket;
		},
		/** Whether `ticket` is still the newest save of `control`. */
		isLatest: (control: K, ticket: number) => latest.get(control) === ticket
	};
}
