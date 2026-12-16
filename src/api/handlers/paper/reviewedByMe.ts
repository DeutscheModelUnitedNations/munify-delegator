import { db } from '#api/db/db';
import type * as schema from '#api/db/schema/index';

/**
 * The papers a reviewer sent a review on, for "Papers I reviewed" in the paper hub: which of them
 * wait for a follow-up review, and the verdict their own last review gave.
 *
 * A paper waits for a follow-up review when its authors handed in a version (submitted or
 * revised, not saved by the team) after the reviewer's last review, and nobody has reviewed since
 * the newest such version. A review by anyone ends the wait: a follow-up is needed once.
 */

type PaperStatus = (typeof schema.paperStatus.enumValues)[number];

/** Statuses of a version the authors hand in. */
const HANDED_IN: readonly PaperStatus[] = ['SUBMITTED', 'REVISED'];

/** A paper with its versions and their reviews, as `reviewedPapersOf` reads it. */
export interface PaperWithReviews {
	id: string;
	versions: readonly {
		version: number;
		createdAt: Date;
		status: PaperStatus;
		editedByTeam: boolean;
		reviews: readonly { reviewerId: string; createdAt: Date; statusAfter: PaperStatus | null }[];
	}[];
}

/** A paper the reviewer reviewed. */
export interface ReviewedPaper {
	paperId: string;
	/** The status the reviewer's own last review gave (null for reviews from before verdicts). */
	myLastVerdict: PaperStatus | null;
	myLastReviewedAt: Date;
	/** When the newest version still waiting for a follow-up review was handed in; null if none. */
	waitingSince: Date | null;
}

const latest = <T extends { createdAt: Date }>(rows: readonly T[]) =>
	rows.reduce<T | undefined>(
		(newest, row) => (!newest || row.createdAt > newest.createdAt ? row : newest),
		undefined
	);

/** One paper as the reviewer sees it; undefined when they never reviewed it. */
function reviewedPaperOf({
	paper,
	reviewerId
}: {
	paper: PaperWithReviews;
	reviewerId: string;
}): ReviewedPaper | undefined {
	const mine = latest(
		paper.versions.flatMap((version) =>
			version.reviews
				.filter((review) => review.reviewerId === reviewerId)
				.map((review) => ({ ...review, reviewedVersion: version.version }))
		)
	);
	if (!mine) return undefined;
	// Versions are compared by number, never by time: a version's and a review's times are when
	// their transactions began, so a later version can carry an earlier time.
	// The newest handed in after the version the own last review was written on, even if that
	// review was sent later:
	const handedIn = paper.versions
		.filter(
			(version) =>
				!version.editedByTeam &&
				HANDED_IN.includes(version.status) &&
				version.version > mine.reviewedVersion
		)
		.reduce<PaperWithReviews['versions'][number] | undefined>(
			(newest, version) => (!newest || version.version > newest.version ? version : newest),
			undefined
		);
	// a review answers the version it was written on: one of an older version, even if sent later,
	// does not answer the handed-in one (a team version saved since and reviewed does)
	const reviewedSince =
		handedIn !== undefined &&
		paper.versions.some(
			(version) => version.version >= handedIn.version && version.reviews.length > 0
		);
	return {
		paperId: paper.id,
		myLastVerdict: mine.statusAfter,
		myLastReviewedAt: mine.createdAt,
		waitingSince: handedIn && !reviewedSince ? handedIn.createdAt : null
	};
}

/**
 * The papers the reviewer reviewed: those waiting for a follow-up review first, the longest waiting
 * on top, then the others, the most recently reviewed first.
 */
export function reviewedPapersOf({
	papers,
	reviewerId
}: {
	papers: readonly PaperWithReviews[];
	reviewerId: string;
}): ReviewedPaper[] {
	return papers
		.flatMap((paper) => reviewedPaperOf({ paper, reviewerId }) ?? [])
		.toSorted((a, b) => {
			if (a.waitingSince && b.waitingSince) {
				return a.waitingSince.getTime() - b.waitingSince.getTime();
			}
			if (a.waitingSince || b.waitingSince) return a.waitingSince ? -1 : 1;
			return b.myLastReviewedAt.getTime() - a.myLastReviewedAt.getTime();
		});
}

/** The papers of a conference the reviewer sent a review on (`reviewedPapersOf`). */
export async function myReviewedPapers({
	conferenceId,
	reviewerId
}: {
	conferenceId: string;
	reviewerId: string;
}): Promise<ReviewedPaper[]> {
	const papers = await db.query.paper.findMany({
		where: {
			delegation: { conferenceId },
			versions: { reviews: { reviewerId } }
		},
		columns: { id: true },
		with: {
			versions: {
				columns: { version: true, createdAt: true, status: true, editedByTeam: true },
				with: { reviews: { columns: { reviewerId: true, createdAt: true, statusAfter: true } } }
			}
		}
	});
	return reviewedPapersOf({ papers, reviewerId });
}
