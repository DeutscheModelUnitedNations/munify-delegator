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

/** How often a mail about the same papers is tried before it counts as told anyway. */
const MAX_MAIL_ATTEMPTS = 3;
/** After how long a mail still `SENDING` was left behind by a process that stopped. */
const STALE_SENDING_MINUTES = 15;

export type TellingStatus = 'SENDING' | 'SENT' | 'FAILED' | 'SKIPPED';

/** One notification about a committee's papers on a channel, as the log has it. */
export interface Telling {
	/** When the newest version it told about was handed in. */
	versionAt: Date;
	toldAt: Date;
	status: TellingStatus;
	updatedAt: Date;
	/** How many attempts at the same notification failed. */
	failed: number;
}

/**
 * Whether a notification in the log counts as told: sent, or on its way. A failed one counts only
 * once it failed `MAX_MAIL_ATTEMPTS` times, so later runs try again until then; one left `SENDING`
 * by a process that stopped counts no more after `STALE_SENDING_MINUTES`.
 */
export function countsAsTold({ telling, now }: { telling: Telling; now: Date }) {
	if (telling.status === 'FAILED') return telling.failed >= MAX_MAIL_ATTEMPTS;
	if (telling.status === 'SENDING') {
		return now.getTime() - telling.updatedAt.getTime() < STALE_SENDING_MINUTES * 60_000;
	}
	return true;
}

/**
 * What a member was told of a committee's papers on a channel: the newest version told about
 * (`toldUpTo`) and when (`lastToldAt`), of what counts as told (`countsAsTold`), and whether a
 * notification is still on its way (`inFlight`). While one is, nothing new is told: should it
 * fail, a later notification must not have moved `toldUpTo` past what it was about.
 */
export function toldSoFarOf({ tellings, now }: { tellings: readonly Telling[]; now: Date }) {
	let toldUpTo: Date | null = null;
	let lastToldAt: Date | null = null;
	let inFlight = false;
	for (const telling of tellings.filter((one) => countsAsTold({ telling: one, now }))) {
		if (!toldUpTo || telling.versionAt > toldUpTo) toldUpTo = telling.versionAt;
		if (!lastToldAt || telling.toldAt > lastToldAt) lastToldAt = telling.toldAt;
		if (telling.status === 'SENDING') inFlight = true;
	}
	return { toldUpTo, lastToldAt, inFlight };
}

/**
 * The Slack claims to take back when the one claimed as `failedId` did not reach the member: it,
 * and every one claimed after it meanwhile. A later message must not leave its papers behind (it
 * would have moved what counts as told past them); the next run tells them all again, at the price
 * of repeating the later ones.
 */
export function takeBackFrom({
	failedId,
	claims
}: {
	failedId: string;
	claims: readonly { id: string; createdAt: Date }[];
}): string[] {
	const failed = claims.find((claim) => claim.id === failedId);
	if (!failed) return [failedId];
	return claims.filter((claim) => claim.createdAt >= failed.createdAt).map((claim) => claim.id);
}
