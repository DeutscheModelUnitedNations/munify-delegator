import formatNames from '#lib/helpers/formatNames';
import {
	hearsOfReviewedPapers,
	isNewsworthyVersion,
	reviewedPaperChoiceOf,
	reviewedPapersPath,
	type ReviewedPaperChoice
} from '#lib/helpers/reviewedPapers';
import type { PaperChannel } from '#lib/helpers/agendaItemSubscriptions';
import type { SubmittedPaper } from '#api/handlers/email/paperSubmittedEmail';
import type { ReviewedPapersPayload } from '#api/handlers/notificationWebhook/webhookRules';
import { pendingSince, withoutDrafted } from './paperNoticeRules';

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

/** Where "Papers you reviewed" opens in the paper hub. */
export const reviewedPapersUrl = ({
	origin,
	conferenceId
}: {
	origin: string;
	conferenceId: string;
}) => `${origin}${reviewedPapersPath(conferenceId)}`;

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

/** A row of the reviewers query: a team member, a paper they reviewed and their first review. */
export interface ReviewerRow {
	team_member_id: string;
	user_id: string;
	role: string;
	paper_id: string;
	/** Seconds since the epoch, as Postgres' `extract(epoch …)` answers it. */
	first_review_at: string;
}

/** A team member who hears of reviewed papers, with when they first reviewed each paper. */
export interface Reviewer {
	id: string;
	userId: string;
	role: string;
	firstReviewAt: Map<string, Date>;
}

/** The rows per team member, only those whose role hears of reviewed papers. */
export function reviewersOf(rows: readonly ReviewerRow[]): Reviewer[] {
	const byMember = new Map<string, Reviewer>();
	for (const row of rows.filter((one) => hearsOfReviewedPapers(one.role))) {
		const member = byMember.get(row.team_member_id) ?? {
			id: row.team_member_id,
			userId: row.user_id,
			role: row.role,
			firstReviewAt: new Map<string, Date>()
		};
		member.firstReviewAt.set(row.paper_id, new Date(Number(row.first_review_at) * 1000));
		byMember.set(member.id, member);
	}
	return [...byMember.values()];
}

/** A stored reviewed paper setting, as far as the notices read it. */
export interface StoredReviewedSetting extends ReviewedPaperChoice {
	userId: string;
	noticesSince: Date | null;
}

/**
 * The reviewers with what decides what they hear: their user, schedule, choice and the agenda
 * items they follow; none without a user or schedule.
 */
export function reviewerMembersOf<U extends { id: string }, Schedule>({
	reviewers,
	users,
	settings,
	schedules,
	follows
}: {
	reviewers: readonly Reviewer[];
	users: readonly U[];
	settings: readonly StoredReviewedSetting[];
	schedules: ReadonlyMap<string, Schedule>;
	follows: readonly (FollowChannels & { teamMemberId: string; agendaItemId: string })[];
}) {
	return reviewers.flatMap((member) => {
		const user = users.find((one) => one.id === member.userId);
		const schedule = schedules.get(member.userId);
		if (!user || schedule === undefined) return [];
		const setting = settings.find((one) => one.userId === member.userId);
		const ownFollows = new Map<string, FollowChannels>(
			follows
				.filter((follow) => follow.teamMemberId === member.id)
				.map((follow) => [follow.agendaItemId, follow])
		);
		return [
			{
				...member,
				user,
				schedule,
				choice: reviewedPaperChoiceOf(setting),
				noticesSince: setting?.noticesSince ?? null,
				follows: ownFollows
			}
		];
	});
}

type PersonName = { givenName: string; familyName: string } | null;

const nameOf = (person: PersonName) =>
	person ? formatNames({ givenName: person.givenName, familyName: person.familyName }) : null;

/** A paper as loaded for the notices: its agenda item, delegation and versions with reviews. */
export interface LoadedPaper {
	id: string;
	type: SubmittedPaper['type'];
	agendaItem: {
		id: string;
		title: string;
		committee: { id: string; abbreviation: string } | null;
	} | null;
	delegation: { conferenceId: string; assignedRole?: SubmittedPaper['role'] };
	versions: readonly {
		id: string;
		version: number;
		status: PaperStatus;
		createdAt: Date;
		editedByTeam: boolean;
		editedByUserId: string | null;
		editedBy: PersonName;
		reviews: readonly {
			id: string;
			createdAt: Date;
			statusAfter: PaperStatus | null;
			reviewerId: string;
			reviewer: PersonName;
		}[];
	}[];
}

/** The paper as the changes of one version describe it; none for a paper on no agenda item. */
function describedPaper({
	paper,
	version,
	conferenceTitle
}: {
	paper: LoadedPaper;
	version: { id: string; version: number; status: PaperStatus };
	conferenceTitle: string;
}) {
	const agendaItem = paper.agendaItem;
	const committee = agendaItem?.committee;
	if (!agendaItem || !committee) return undefined;
	return {
		agendaItemId: agendaItem.id,
		paper: {
			paperId: paper.id,
			versionId: version.id,
			conferenceId: paper.delegation.conferenceId,
			conferenceTitle,
			committeeId: committee.id,
			committeeAbbreviation: committee.abbreviation,
			agendaItem: agendaItem.title,
			type: paper.type,
			status: version.status,
			version: version.version,
			role: paper.delegation.assignedRole ?? null
		}
	};
}

/** The versions saved after `after` and the reviews loaded, as changes. */
export function paperChangesOf({
	papers,
	after,
	conferenceTitle
}: {
	papers: readonly LoadedPaper[];
	after: Date;
	conferenceTitle: string;
}): PaperChange[] {
	return papers.flatMap((paper) =>
		paper.versions.flatMap((version): PaperChange[] => {
			const described = describedPaper({ paper, version, conferenceTitle });
			if (!described) return [];
			const reviews = version.reviews.map((review): PaperChange => ({
				...described,
				id: review.id,
				kind: 'REVIEW',
				at: review.createdAt,
				status: review.statusAfter ?? version.status,
				byTeam: false,
				actorId: review.reviewerId,
				actorName: nameOf(review.reviewer)
			}));
			if (version.createdAt <= after) return reviews;
			const saved: PaperChange = {
				...described,
				id: version.id,
				kind: 'VERSION',
				at: version.createdAt,
				status: version.status,
				byTeam: version.editedByTeam,
				actorId: version.editedByUserId,
				actorName: nameOf(version.editedBy)
			};
			return [saved, ...reviews];
		})
	);
}

/** What is known of the papers: their changes, status now and which have a review draft. */
export interface KnownChanges {
	changes: readonly PaperChange[];
	statusOf: ReadonlyMap<string, PaperStatus>;
	drafted: ReadonlySet<string>;
}

/**
 * The changes waiting for the member on the channel, oldest first: those that count for them
 * (`changesFor`), not told by a follow, and for a webhook none on a paper with a review draft.
 */
export function waitingChanges({
	member,
	channel,
	known,
	after
}: {
	member: {
		userId: string;
		firstReviewAt: ReadonlyMap<string, Date>;
		follows: ReadonlyMap<string, FollowChannels>;
	};
	channel: PaperChannel;
	known: KnownChanges;
	after: Date;
}): PaperChange[] {
	const counting = changesFor({
		changes: known.changes,
		firstReviewAt: member.firstReviewAt,
		userId: member.userId,
		after
	}).filter(
		(change) =>
			!toldByFollow({
				change,
				paperStatus: known.statusOf.get(change.paper.paperId) ?? change.status,
				follow: member.follows.get(change.agendaItemId),
				channel
			})
	);
	const pending =
		channel === 'WEBHOOK'
			? withoutDrafted({
					pending: counting.map((change) => ({ ...change, paperId: change.paper.paperId })),
					draftedPaperIds: known.drafted
				})
			: counting;
	return pending.toSorted((a, b) => a.at.getTime() - b.at.getTime());
}

/**
 * The papers among the changes up to `until` that count for the member, once each, as their newest
 * change describes them, in the order they first changed.
 */
export function changedPapers({
	changes,
	reviewer,
	after,
	until
}: {
	changes: readonly PaperChange[];
	reviewer: { userId: string; firstReviewAt: ReadonlyMap<string, Date> };
	after: Date;
	until: Date;
}): SubmittedPaper[] {
	const changed = changesFor({
		changes: changes.filter((change) => change.at <= until),
		firstReviewAt: reviewer.firstReviewAt,
		userId: reviewer.userId,
		after
	}).toSorted((a, b) => a.at.getTime() - b.at.getTime());
	const papers = new Map<string, SubmittedPaper>();
	for (const change of changed) papers.set(change.paper.paperId, change.paper);
	return [...papers.values()];
}

/** The webhook a notice row names: the one called, on the webhook channel only. */
export const noticeWebhookId = ({
	channel,
	webhook
}: {
	channel: PaperChannel;
	webhook: { id: string } | undefined;
}) => (channel === 'WEBHOOK' ? (webhook?.id ?? null) : null);

/**
 * From when the summary counts changes for the member (`changesSince` from the last summary);
 * undefined when they left reviewed papers out of it.
 */
export function summarySince({
	setting,
	since,
	until
}: {
	setting: (ReviewedPaperChoice & { noticesSince: Date | null }) | undefined;
	since: Date | null;
	until: Date;
}) {
	if (!reviewedPaperChoiceOf(setting).digest) return undefined;
	return changesSince({ toldUpTo: since, noticesSince: setting?.noticesSince ?? null, now: until });
}
