import {
	paperTopicsOf,
	wantsPaperNotification,
	type NotificationChannel,
	type NotifiedMember,
	type StoredPreference
} from '#lib/helpers/teamNotifications';
import { cooledDown, waitedLongEnough } from '#lib/helpers/notificationSchedule';

/** When and on which channels `paperNotices.ts` tells of submitted papers: the pure part. */

/** The committees a member hears of papers in, and on which channels they want it. */
export function paperChannelsOf({
	member,
	slackAvailable
}: {
	member: NotifiedMember & {
		preferences: readonly StoredPreference[];
		user: { messageNotificationEmails: boolean };
	};
	slackAvailable: boolean;
}): { committeeId: string; channel: NotificationChannel }[] {
	const committees = new Set(
		member.functions.flatMap((held) => (held.committeeId ? [held.committeeId] : []))
	);
	return [...committees].flatMap((committeeId) => {
		if (paperTopicsOf({ member, committeeId }).length === 0) return [];
		const wants = (channel: NotificationChannel) =>
			wantsPaperNotification({
				member,
				committeeId,
				preferences: member.preferences,
				channel,
				mailByDefault: member.user.messageNotificationEmails
			});
		const channels: NotificationChannel[] = [];
		if (wants('EMAIL')) channels.push('EMAIL');
		if (slackAvailable && wants('SLACK')) channels.push('SLACK');
		return channels.map((channel) => ({ committeeId, channel }));
	});
}

/** Of several versions of one paper, the newest; in the order the papers were first handed in. */
export function newestPerPaper<T extends { paperId: string; submittedAt: Date }>(
	versions: readonly T[]
): T[] {
	const newest = new Map<string, T>();
	for (const version of versions) {
		const known = newest.get(version.paperId);
		if (!known || version.submittedAt > known.submittedAt) newest.set(version.paperId, version);
	}
	return [...newest.values()];
}

/**
 * Whether what waits is to be told now: the oldest waited the member's delay, and the pause after
 * the last notification on this channel is over.
 */
export function papersDue({
	pending,
	lastToldAt,
	schedule,
	now
}: {
	pending: readonly { submittedAt: Date }[];
	lastToldAt: Date | null;
	schedule: { delayMinutes: number; cooldownMinutes: number };
	now: Date;
}) {
	const oldest = pending[0];
	if (!oldest) return false;
	return (
		waitedLongEnough({ since: oldest.submittedAt, now, delayMinutes: schedule.delayMinutes }) &&
		cooledDown({ lastToldAt, now, cooldownMinutes: schedule.cooldownMinutes })
	);
}
