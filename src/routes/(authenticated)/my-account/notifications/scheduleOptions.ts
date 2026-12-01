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
