import { db, schema } from '#api/db/db';
import { and, eq, ne, sql } from 'drizzle-orm';

/**
 * Review drafts in progress: so that two reviewers do not review the same paper, every reviewer of
 * a conference sees who else has a draft of a paper's current version, since when and when it was
 * last changed. Nothing here tells whether a person or an AI assistant wrote it: no origin, and
 * times only to the full hour, so that an assistant's single write and a reviewer's saves look
 * alike. A draft written for an older version no longer counts.
 */

const HOUR = 60 * 60 * 1000;

/** The time cut to its full hour (UTC), so that drafts cannot be compared by the minute. */
export function toFullHour(time: Date) {
	return new Date(Math.floor(time.getTime() / HOUR) * HOUR);
}

export interface ReviewDraftInProgress {
	paperId: string;
	reviewerId: string;
	reviewerGivenName: string;
	reviewerFamilyName: string;
	/** When the reviewer began the draft, to the full hour. */
	startedAt: Date;
	/** When the draft was last changed, to the full hour. */
	lastChangedAt: Date;
}

/** A stored draft as `inProgress` reads it. */
export interface StoredDraft {
	paperId: string;
	reviewerId: string;
	reviewerGivenName: string;
	reviewerFamilyName: string;
	paperVersionId: string;
	latestVersionId: string | null;
	startedAt: Date;
	updatedAt: Date;
}

/**
 * The drafts others see: those for their paper's current version and not the caller's own, with
 * their times cut to the hour, the earliest started first.
 */
export function inProgress({
	drafts,
	callerId
}: {
	drafts: readonly StoredDraft[];
	callerId: string;
}): ReviewDraftInProgress[] {
	return drafts
		.filter((draft) => draft.reviewerId !== callerId)
		.filter((draft) => draft.paperVersionId === draft.latestVersionId)
		.map((draft) => ({
			paperId: draft.paperId,
			reviewerId: draft.reviewerId,
			reviewerGivenName: draft.reviewerGivenName,
			reviewerFamilyName: draft.reviewerFamilyName,
			startedAt: toFullHour(draft.startedAt),
			lastChangedAt: toFullHour(draft.updatedAt)
		}))
		.toSorted(
			(a, b) =>
				a.startedAt.getTime() - b.startedAt.getTime() || a.reviewerId.localeCompare(b.reviewerId)
		);
}

/**
 * The other reviewers' drafts of a conference's papers (or of one of them), for a caller already
 * allowed to review the conference's papers. Reads every reviewer's draft, but answers none of
 * their text, verdict or origin.
 */
export async function reviewDraftsInProgress({
	conferenceId,
	paperId,
	callerId
}: {
	conferenceId: string;
	paperId?: string;
	callerId: string;
}) {
	const draft = schema.paperReviewDraft;
	const latestVersionId = sql<string | null>`(
		select ${schema.paperVersion.id} from ${schema.paperVersion}
		where ${schema.paperVersion.paperId} = ${draft.paperId}
		order by ${schema.paperVersion.version} desc limit 1
	)`;
	const drafts = await db
		.select({
			paperId: draft.paperId,
			reviewerId: draft.reviewerId,
			reviewerGivenName: schema.user.givenName,
			reviewerFamilyName: schema.user.familyName,
			paperVersionId: draft.paperVersionId,
			latestVersionId,
			startedAt: draft.startedAt,
			updatedAt: draft.updatedAt
		})
		.from(draft)
		.innerJoin(schema.paper, eq(schema.paper.id, draft.paperId))
		.innerJoin(schema.delegation, eq(schema.delegation.id, schema.paper.delegationId))
		.innerJoin(schema.user, eq(schema.user.id, draft.reviewerId))
		.where(
			and(
				eq(schema.delegation.conferenceId, conferenceId),
				ne(draft.reviewerId, callerId),
				paperId === undefined ? undefined : eq(draft.paperId, paperId)
			)
		);
	return inProgress({ drafts, callerId });
}

/**
 * The other reviewers' drafts of one paper's current version, for the caller about to write one;
 * empty when nobody else is working on it.
 */
export async function otherDraftsOfPaper({
	paperId,
	callerId
}: {
	paperId: string;
	callerId: string;
}) {
	const [paper] = await db
		.select({ conferenceId: schema.delegation.conferenceId })
		.from(schema.paper)
		.innerJoin(schema.delegation, eq(schema.delegation.id, schema.paper.delegationId))
		.where(eq(schema.paper.id, paperId));
	if (!paper) return [];
	return reviewDraftsInProgress({ conferenceId: paper.conferenceId, paperId, callerId });
}
