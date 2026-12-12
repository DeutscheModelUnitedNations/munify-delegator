import { cooledDown, waitedLongEnough } from '#lib/helpers/notificationSchedule';
import {
	subscriptionChannels,
	type PaperChannel,
	type WebhookState
} from '#lib/helpers/agendaItemSubscriptions';
import type { SubmittedPaper } from '#api/handlers/email/paperSubmittedEmail';
import type { WebhookPayload } from '#api/handlers/notificationWebhook/webhookRules';

/** What the notices load of a paper to describe it: its agenda item, committee and role. */
export const DESCRIBED_PAPER = {
	agendaItem: {
		columns: { id: true, title: true },
		with: { committee: { columns: { id: true, abbreviation: true } } }
	},
	delegation: {
		columns: { conferenceId: true },
		with: {
			assignedRole: { columns: { id: true, kind: true, name: true, nationAlpha3Code: true } }
		}
	}
} as const;

/** A version waiting to be told, as the notifications describe it. */
export interface PendingVersion extends SubmittedPaper {
	agendaItemId: string;
	submittedAt: Date;
}

/** When and on which channels `paperNotices.ts` tells of submitted papers: the pure part. */

/** A member as the paper notices see them: their role and the agenda items they follow. */
export interface FollowingMember {
	role: string;
	subscriptions: readonly {
		agendaItemId: string;
		email: boolean;
		slack: boolean;
		webhookId: string | null;
	}[];
}

/**
 * The agenda items a member hears of papers in right now, and on which channels: those they follow,
 * of one agenda item when `agendaItemId` names it (on a submission), all of them in a run. Slack
 * only with a workspace, a webhook only while it may be called (`webhookUsable`).
 */
export function channelsToTell({
	member,
	slackAvailable,
	webhooks,
	aiAllowed,
	now,
	agendaItemId
}: {
	member: FollowingMember;
	slackAvailable: boolean;
	webhooks: ReadonlyMap<string, WebhookState>;
	aiAllowed: boolean;
	now: Date;
	agendaItemId?: string;
}): { agendaItemId: string; channel: PaperChannel; webhookId: string | null }[] {
	return member.subscriptions
		.filter((subscription) => !agendaItemId || subscription.agendaItemId === agendaItemId)
		.flatMap((subscription) =>
			subscriptionChannels({
				subscription,
				role: member.role,
				slackAvailable,
				webhook: subscription.webhookId ? webhooks.get(subscription.webhookId) : undefined,
				aiAllowed,
				now
			}).map((channel) => ({
				agendaItemId: subscription.agendaItemId,
				channel,
				webhookId: channel === 'WEBHOOK' ? subscription.webhookId : null
			}))
		);
}

/**
 * What a webhook is called about: the pending versions of papers nobody prepares a review for yet
 * (no review draft), so two assistants do not work on the same paper.
 */
export function withoutDrafted<T extends { paperId: string }>({
	pending,
	draftedPaperIds
}: {
	pending: readonly T[];
	draftedPaperIds: ReadonlySet<string>;
}): T[] {
	return pending.filter((version) => !draftedPaperIds.has(version.paperId));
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

const LOOKBACK_DAYS = 7;

/**
 * From when versions are still to be told: after the newest one told, and a week back at most,
 * so a member never hears of old papers at once.
 */
export function pendingSince({ toldUpTo, now }: { toldUpTo: Date | null; now: Date }) {
	const floor = new Date(now.getTime() - LOOKBACK_DAYS * 86_400_000);
	return toldUpTo && toldUpTo > floor ? toldUpTo : floor;
}

/**
 * What one notification names of the pending versions: the newest version of each paper, and the
 * newest version of all (what the log keys it by). Undefined when nothing is pending.
 */
export function noticeOf<T extends { paperId: string; versionId: string; submittedAt: Date }>(
	pending: readonly T[]
): { papers: readonly [T, ...T[]]; newestVersionId: string } | undefined {
	const [first, ...rest] = newestPerPaper(pending);
	const newest = pending.at(-1);
	if (!first || !newest) return undefined;
	return { papers: [first, ...rest], newestVersionId: newest.versionId };
}

/** A loaded version as the notifications describe it; none for a paper on no committee's agenda. */
export function pendingVersionOf({
	version,
	conferenceTitle
}: {
	version: {
		id: string;
		version: number;
		status: SubmittedPaper['status'];
		createdAt: Date;
		paper: {
			id: string;
			type: SubmittedPaper['type'];
			agendaItem: {
				id: string;
				title: string;
				committee: { id: string; abbreviation: string } | null;
			} | null;
			delegation: { conferenceId: string; assignedRole: SubmittedPaper['role'] | null };
		};
	};
	conferenceTitle: string;
}): PendingVersion[] {
	const { paper } = version;
	const { agendaItem } = paper;
	const committee = agendaItem?.committee;
	if (!agendaItem || !committee) return [];
	return [
		{
			paperId: paper.id,
			versionId: version.id,
			conferenceId: paper.delegation.conferenceId,
			conferenceTitle,
			committeeId: committee.id,
			agendaItemId: agendaItem.id,
			committeeAbbreviation: committee.abbreviation,
			agendaItem: agendaItem.title,
			type: paper.type,
			status: version.status,
			version: version.version,
			role: paper.delegation.assignedRole ?? null,
			submittedAt: version.createdAt
		}
	];
}

/** What a webhook is told about the papers due on an agenda item: links, no texts. */
export function webhookPayloadOf({
	telling,
	papers,
	urlOf
}: {
	telling: { conferenceId: string; conferenceTitle: string; agendaItemId: string };
	papers: readonly [SubmittedPaper, ...SubmittedPaper[]];
	urlOf: (paper: SubmittedPaper) => string;
}): WebhookPayload {
	const [first] = papers;
	return {
		conferenceId: telling.conferenceId,
		conferenceTitle: telling.conferenceTitle,
		agendaItemId: telling.agendaItemId,
		agendaItemTitle: first.agendaItem,
		committeeAbbreviation: first.committeeAbbreviation,
		papers: papers.map((paper) => ({
			paperId: paper.paperId,
			versionId: paper.versionId,
			version: paper.version,
			url: urlOf(paper)
		}))
	};
}

/**
 * A load run at its first use and kept for the later ones. A failed load is not kept: the next
 * use tries again, instead of every mail failing.
 */
export function loadedOnce<T>(load: () => Promise<T>): () => Promise<T> {
	let loaded: Promise<T> | undefined;
	return () =>
		(loaded ??= load().catch((error: unknown) => {
			loaded = undefined;
			throw error;
		}));
}
