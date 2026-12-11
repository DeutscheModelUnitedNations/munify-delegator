import { isNewsworthyVersion } from '#lib/helpers/reviewedPapers';
import type { PaperChannel } from '#lib/helpers/agendaItemSubscriptions';
import type { SubmittedPaper } from '#api/handlers/email/paperSubmittedEmail';
import type { ReviewedPapersPayload } from '#api/handlers/notificationWebhook/webhookRules';
import { pendingSince } from './paperNoticeRules';

/**
 * Changes on the papers a team member reviewed, the pure part of `reviewedPaperNotices.ts`: which
 * changes count for them, which a followed agenda item tells already, and how a notice names them.
 */

type PaperStatus = SubmittedPaper['status'];

/** A new version of a paper, or a review of it, as the notices see it. */
export interface PaperChange {
	/** The version's or the review's id. */
	id: string;
	kind: 'VERSION' | 'REVIEW';
	at: Date;
	/** The paper as its notices describe it; `version`/`versionId` are the version saved or reviewed. */
	paper: SubmittedPaper;
	agendaItemId: string;
	/** `VERSION`: the version's status; `REVIEW`: the status the review gave. */
	status: PaperStatus;
	/** `VERSION`: saved by the team rather than handed in by the authors. */
	byTeam: boolean;
	/** Who did it: the team member saving the version, the reviewer; none for the authors. */
	actorId: string | null;
	actorName: string | null;
}

/**
 * The changes that count for a member: on papers they reviewed, after their own first review there
 * and after `after`, not their own doing, and of versions only those handed in or saved by the team.
 */
export function changesFor({
	changes,
	firstReviewAt,
	userId,
	after
}: {
	changes: readonly PaperChange[];
	/** Per paper the member reviewed, when they first did. */
	firstReviewAt: ReadonlyMap<string, Date>;
	userId: string;
	after: Date;
}): PaperChange[] {
	return changes.filter((change) => {
		const reviewedAt = firstReviewAt.get(change.paper.paperId);
		if (!reviewedAt || change.at <= reviewedAt || change.at <= after) return false;
		if (change.actorId === userId) return false;
		return (
			change.kind === 'REVIEW' ||
			isNewsworthyVersion({ status: change.status, editedByTeam: change.byTeam })
		);
	});
}

/** A followed agenda item's channels, as far as they decide what it tells. */
export interface FollowChannels {
	email: boolean;
	slack: boolean;
	webhookId: string | null;
}

const HANDED_IN: readonly PaperStatus[] = ['SUBMITTED', 'REVISED'];

/**
 * Whether a followed agenda item tells the change on the channel already (`paperNotices.ts`): a
 * version the authors handed in, of a paper still waiting for a review, on an agenda item the
 * member follows on that channel. Those are left out here, so each version reaches them once.
 */
export function toldByFollow({
	change,
	paperStatus,
	follow,
	channel
}: {
	change: PaperChange;
	paperStatus: PaperStatus;
	follow: FollowChannels | undefined;
	channel: PaperChannel;
}) {
	if (!follow || change.kind !== 'VERSION' || change.byTeam) return false;
	if (!HANDED_IN.includes(change.status) || !HANDED_IN.includes(paperStatus)) return false;
	if (channel === 'EMAIL') return follow.email;
	if (channel === 'SLACK') return follow.slack;
	return follow.webhookId !== null;
}

/**
 * From when changes are still to be told: after the newest one told, a week back at most
 * (`pendingSince`), and never before `noticesSince`.
 */
export function changesSince({
	toldUpTo,
	noticesSince,
	now
}: {
	toldUpTo: Date | null;
	noticesSince: Date | null;
	now: Date;
}) {
	const since = pendingSince({ toldUpTo, now });
	return noticesSince && noticesSince > since ? noticesSince : since;
}

/** What one notice names: the changes in the order they happened, and the newest one's time. */
export function reviewedNoticeOf(
	changes: readonly PaperChange[]
):
	| { changes: readonly [PaperChange, ...PaperChange[]]; toldUpTo: Date; paperIds: string[] }
	| undefined {
	const [first, ...rest] = changes.toSorted((a, b) => a.at.getTime() - b.at.getTime());
	if (!first) return undefined;
	const sorted: [PaperChange, ...PaperChange[]] = [first, ...rest];
	return {
		changes: sorted,
		toldUpTo: sorted.at(-1)?.at ?? first.at,
		paperIds: [...new Set(sorted.map((change) => change.paper.paperId))]
	};
}

/** Where a change's paper opens. */
export const changeUrl = ({ origin, change }: { origin: string; change: PaperChange }) =>
	`${origin}/dashboard/${change.paper.conferenceId}/paperhub/${change.paper.paperId}`;

/** What a webhook is told: what changed and the links, never who did it. */
export function reviewedWebhookPayloadOf({
	conferenceId,
	conferenceTitle,
	changes,
	origin
}: {
	conferenceId: string;
	conferenceTitle: string;
	changes: readonly PaperChange[];
	origin: string;
}): ReviewedPapersPayload {
	return {
		event: 'reviewedPapersChanged',
		conferenceId,
		conferenceTitle,
		changes: changes.map((change) => ({
			paperId: change.paper.paperId,
			kind: change.kind,
			versionId: change.paper.versionId,
			version: change.paper.version,
			byTeam: change.byTeam,
			statusAfter: change.kind === 'REVIEW' ? change.status : null,
			url: changeUrl({ origin, change })
		}))
	};
}
