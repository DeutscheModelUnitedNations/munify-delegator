import { and, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { CERTIFICATE_SECRET } from '$app/env/private';
import { db } from '#api/db/db';
import * as schema from '#api/db/schema/index';
import { paperReviewPubsub } from '#api/pubsub';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';
import { reviewerCodeOf, reviewerKeyOf, weekOf } from './reviewerKey';
import {
	REVIEW_FEEDBACK_MIN_COUNT,
	REVIEW_FEEDBACK_TAGS,
	isRateableOutcome,
	type ReviewFeedbackTag
} from '#lib/helpers/reviewFeedback';

/**
 * Authors rate how helpful a review was, anonymously (`docs/architecture/review-feedback.md`).
 * A rating row names no review, paper or author: only the conference, a keyed hash of the reviewer
 * (`reviewerKeyOf`), the week, the review's outcome and the paper's type. The review is marked as
 * rated in a row of its own (`reviewFeedbackReceipt`) that says nothing about the rating.
 */

export const reviewRatingSchema = z
	.number()
	.int()
	.min(1, { error: () => m.reviewFeedbackInvalidRating() })
	.max(5, { error: () => m.reviewFeedbackInvalidRating() });

export const reviewFeedbackTagsSchema = z
	.array(z.enum(REVIEW_FEEDBACK_TAGS))
	.min(1, { error: () => m.reviewFeedbackNoTags() })
	.max(REVIEW_FEEDBACK_TAGS.length)
	.transform((tags) => [...new Set(tags)]);

const REFUSAL_MESSAGES = {
	SURVEY_OFF: () => m.reviewFeedbackSurveyOff(),
	NOT_RATEABLE: () => m.reviewFeedbackNotRateable()
} as const;

/**
 * Whether a review can be rated: not while its conference switched the survey off, and only when
 * it gave feedback (`isRateableOutcome`). Answers the outcome to store when it can.
 */
export function rateDecisionOf<Outcome extends string>({
	surveyOn,
	outcome
}: {
	surveyOn: boolean;
	outcome: Outcome | null;
}): { refusal: keyof typeof REFUSAL_MESSAGES } | { refusal: null; outcome: Outcome } {
	if (!surveyOn) return { refusal: 'SURVEY_OFF' };
	if (outcome === null || !isRateableOutcome(outcome)) return { refusal: 'NOT_RATEABLE' };
	return { refusal: null, outcome };
}

/** What the author of a review is asked: whether they can rate it, and whether they did. */
export type HelpfulnessFeedbackState = 'OPEN' | 'RATED' | 'NOT_ASKED';

/** The survey state of one review: rated, open, or not asked (`rateDecisionOf` refuses it). */
export function surveyStateOf({
	surveyOn,
	outcome,
	rated
}: {
	surveyOn: boolean;
	outcome: string | null;
	rated: boolean;
}): HelpfulnessFeedbackState {
	if (rated) return 'RATED';
	return rateDecisionOf({ surveyOn, outcome }).refusal ? 'NOT_ASKED' : 'OPEN';
}

/**
 * Records the rating of a review whose author the caller is (checked by the caller): refused with
 * CONFLICT when the conference does not ask, the review has no feedback to rate (no review) or
 * was rated before. Returns the rating's id, with which the same author adds tags once.
 */
export async function rateReview({
	reviewId,
	rating,
	now = new Date()
}: {
	reviewId: string;
	rating: number;
	now?: Date;
}) {
	const feedbackId = await db.transaction(async (tx) => {
		const review = await tx.query.paperReview.findFirst({
			where: { id: reviewId },
			columns: { reviewerId: true, statusAfter: true },
			with: {
				paperVersion: {
					columns: {},
					with: {
						paper: {
							columns: { type: true },
							with: {
								delegation: {
									columns: { conferenceId: true },
									with: { conference: { columns: { reviewFeedbackSurvey: true } } }
								}
							}
						}
					}
				}
			}
		});
		if (!review) throw apiError({ code: 'NOT_FOUND', message: m.reviewFeedbackNotFound() });
		const { paper } = review.paperVersion;
		const { conferenceId, conference } = paper.delegation;
		const decision = rateDecisionOf({
			surveyOn: conference.reviewFeedbackSurvey,
			outcome: review.statusAfter
		});
		if (decision.refusal) {
			throw apiError({ code: 'CONFLICT', message: REFUSAL_MESSAGES[decision.refusal]() });
		}
		const { outcome } = decision;

		const [receipt] = await tx
			.insert(schema.reviewFeedbackReceipt)
			.values({ paperReviewId: reviewId })
			.onConflictDoNothing()
			.returning({ paperReviewId: schema.reviewFeedbackReceipt.paperReviewId });
		if (!receipt) throw apiError({ code: 'CONFLICT', message: m.reviewFeedbackAlreadyRated() });

		const [written] = await tx
			.insert(schema.reviewFeedback)
			.values({
				conferenceId,
				reviewerKey: await reviewerKeyOf({
					secret: CERTIFICATE_SECRET,
					conferenceId,
					reviewerId: review.reviewerId
				}),
				rating,
				reviewOutcome: outcome,
				paperType: paper.type,
				week: weekOf(now)
			})
			.returning({ id: schema.reviewFeedback.id });
		return written.id;
	});
	// the author's view of the review (`helpfulnessFeedback`) changes; the rating has no readers
	paperReviewPubsub.updated(reviewId);
	return feedbackId;
}

/**
 * Adds the tags to a rating that has none yet, in the conference of the review the caller just
 * rated (checked by the caller). CONFLICT once it has tags: they are given once, like the rating.
 */
export async function addReviewFeedbackTags({
	feedbackId,
	conferenceId,
	tags
}: {
	feedbackId: string;
	conferenceId: string;
	tags: ReviewFeedbackTag[];
}) {
	const updated = await db
		.update(schema.reviewFeedback)
		.set({ tags })
		.where(
			and(
				eq(schema.reviewFeedback.id, feedbackId),
				eq(schema.reviewFeedback.conferenceId, conferenceId),
				sql`cardinality(${schema.reviewFeedback.tags}) = 0`
			)
		)
		.returning({ id: schema.reviewFeedback.id });
	if (updated.length === 0) {
		throw apiError({ code: 'CONFLICT', message: m.reviewFeedbackTagsGiven() });
	}
}

/** Which of `reviewIds` were rated. */
async function ratedReviewIds(reviewIds: readonly string[]) {
	if (reviewIds.length === 0) return new Set<string>();
	const rows = await db
		.select({ id: schema.reviewFeedbackReceipt.paperReviewId })
		.from(schema.reviewFeedbackReceipt)
		.where(inArray(schema.reviewFeedbackReceipt.paperReviewId, [...reviewIds]));
	return new Set(rows.map((row) => row.id));
}

/**
 * The survey state of each of `reviewIds`, all of them reviews of the caller's own papers:
 * NOT_ASKED where the conference does not ask or the review gave no feedback.
 */
export async function helpfulnessFeedbackOf(reviewIds: readonly string[]) {
	const result = new Map<string, HelpfulnessFeedbackState>();
	if (reviewIds.length === 0) return result;
	const [reviews, rated] = await Promise.all([
		db.query.paperReview.findMany({
			where: { id: { in: [...reviewIds] } },
			columns: { id: true, statusAfter: true },
			with: {
				paperVersion: {
					columns: {},
					with: {
						paper: {
							columns: {},
							with: {
								delegation: {
									columns: {},
									with: { conference: { columns: { reviewFeedbackSurvey: true } } }
								}
							}
						}
					}
				}
			}
		}),
		ratedReviewIds(reviewIds)
	]);
	for (const review of reviews) {
		result.set(
			review.id,
			surveyStateOf({
				surveyOn: review.paperVersion.paper.delegation.conference.reviewFeedbackSurvey,
				outcome: review.statusAfter,
				rated: rated.has(review.id)
			})
		);
	}
	return result;
}

/** The conference of a review, for the tags of its rating. */
export async function conferenceOfReview(reviewId: string) {
	const review = await db.query.paperReview.findFirst({
		where: { id: reviewId },
		columns: {},
		with: {
			paperVersion: {
				columns: {},
				with: {
					paper: { columns: {}, with: { delegation: { columns: { conferenceId: true } } } }
				}
			}
		}
	});
	return review?.paperVersion.paper.delegation.conferenceId;
}

// --- Statistics ------------------------------------------------------------------------------

export type ReviewFeedbackRow = Pick<
	typeof schema.reviewFeedback.$inferSelect,
	'reviewerKey' | 'rating' | 'tags' | 'reviewOutcome' | 'paperType' | 'week'
>;

type Distribution = [number, number, number, number, number];

/** A group of ratings: its size, and average and distribution once it is large enough. */
export interface RatingGroup {
	count: number;
	/** False while fewer than `REVIEW_FEEDBACK_MIN_COUNT` ratings (or only one reviewer) are in it. */
	shown: boolean;
	average: number | null;
	distribution: Distribution | null;
}

export interface ReviewerStats extends RatingGroup {
	code: string;
	/** The tags given most, most first, at most three; empty while the group is hidden. */
	topTags: ReviewFeedbackTag[];
}

export interface ReviewFeedbackStatistics {
	minCount: number;
	/** Reviews of the conference with feedback an author could rate (ACCEPTED, CHANGES_REQUESTED). */
	rateableReviews: number;
	overall: RatingGroup;
	tags: { tag: ReviewFeedbackTag; count: number }[];
	reviewers: ReviewerStats[];
	byOutcome: ({ outcome: string } & RatingGroup)[];
	byPaperType: ({ paperType: string } & RatingGroup)[];
	byWeek: ({ week: Date } & RatingGroup)[];
}

function distributionOf(rows: readonly ReviewFeedbackRow[]): Distribution {
	const distribution: Distribution = [0, 0, 0, 0, 0];
	for (const row of rows) distribution[row.rating - 1] += 1;
	return distribution;
}

/**
 * The size of a group, and its average and distribution when they cannot single anybody out: at
 * least `minCount` ratings, and (for breakdowns across reviewers) of at least two reviewers.
 */
export function ratingGroupOf({
	rows,
	minCount = REVIEW_FEEDBACK_MIN_COUNT,
	minReviewers = 1
}: {
	rows: readonly ReviewFeedbackRow[];
	minCount?: number;
	minReviewers?: number;
}): RatingGroup {
	const reviewers = new Set(rows.map((row) => row.reviewerKey)).size;
	const shown = rows.length >= minCount && reviewers >= minReviewers;
	if (!shown) return { count: rows.length, shown, average: null, distribution: null };
	const sum = rows.reduce((total, row) => total + row.rating, 0);
	return {
		count: rows.length,
		shown,
		average: Math.round((sum / rows.length) * 100) / 100,
		distribution: distributionOf(rows)
	};
}

function groupBy<K>(rows: readonly ReviewFeedbackRow[], keyOf: (row: ReviewFeedbackRow) => K) {
	const groups = new Map<K, ReviewFeedbackRow[]>();
	for (const row of rows) {
		const key = keyOf(row);
		const group = groups.get(key);
		if (group) group.push(row);
		else groups.set(key, [row]);
	}
	return groups;
}

function tagCountsOf(rows: readonly ReviewFeedbackRow[]) {
	const counts = new Map<ReviewFeedbackTag, number>();
	for (const row of rows) for (const tag of row.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
	return REVIEW_FEEDBACK_TAGS.map((tag) => ({ tag, count: counts.get(tag) ?? 0 }))
		.filter((entry) => entry.count > 0)
		.sort((a, b) => b.count - a.count);
}

/**
 * The statistics of a conference's ratings. Reviewers appear by code, best average first; groups
 * too small to show (`ratingGroupOf`) keep only their size. Breakdowns by outcome, paper type and
 * week also need two reviewers in a group, so none reads as one person's average.
 */
export function reviewFeedbackStatisticsOf({
	rows,
	rateableReviews,
	minCount = REVIEW_FEEDBACK_MIN_COUNT
}: {
	rows: readonly ReviewFeedbackRow[];
	rateableReviews: number;
	minCount?: number;
}): ReviewFeedbackStatistics {
	const breakdown = { minCount, minReviewers: 2 };
	const reviewers = [...groupBy(rows, (row) => row.reviewerKey)].map(([key, group]) => {
		const stats = ratingGroupOf({ rows: group, minCount });
		return {
			...stats,
			code: reviewerCodeOf(key),
			topTags: stats.shown
				? tagCountsOf(group)
						.slice(0, 3)
						.map((entry) => entry.tag)
				: []
		};
	});
	reviewers.sort(
		(a, b) =>
			Number(b.shown) - Number(a.shown) ||
			(b.average ?? 0) - (a.average ?? 0) ||
			b.count - a.count ||
			a.code.localeCompare(b.code)
	);
	const overall = ratingGroupOf({ rows, minCount });
	return {
		minCount,
		rateableReviews,
		overall,
		tags: overall.shown ? tagCountsOf(rows) : [],
		reviewers,
		byOutcome: [...groupBy(rows, (row) => row.reviewOutcome)]
			.map(([outcome, group]) => ({ outcome, ...ratingGroupOf({ rows: group, ...breakdown }) }))
			.sort((a, b) => a.outcome.localeCompare(b.outcome)),
		byPaperType: [...groupBy(rows, (row) => row.paperType)]
			.map(([paperType, group]) => ({ paperType, ...ratingGroupOf({ rows: group, ...breakdown }) }))
			.sort((a, b) => a.paperType.localeCompare(b.paperType)),
		byWeek: [...groupBy(rows, (row) => row.week.getTime())]
			.map(([time, group]) => ({
				week: new Date(time),
				...ratingGroupOf({ rows: group, ...breakdown })
			}))
			.sort((a, b) => a.week.getTime() - b.week.getTime())
	};
}

/** The ratings of a conference and how many of its reviews could be rated. */
export async function reviewFeedbackStatisticsOfConference(conferenceId: string) {
	const [rows, [rateable]] = await Promise.all([
		db
			.select({
				reviewerKey: schema.reviewFeedback.reviewerKey,
				rating: schema.reviewFeedback.rating,
				tags: schema.reviewFeedback.tags,
				reviewOutcome: schema.reviewFeedback.reviewOutcome,
				paperType: schema.reviewFeedback.paperType,
				week: schema.reviewFeedback.week
			})
			.from(schema.reviewFeedback)
			.where(eq(schema.reviewFeedback.conferenceId, conferenceId)),
		db
			.select({ count: sql<number>`count(*)::int` })
			.from(schema.paperReview)
			.innerJoin(schema.paperVersion, eq(schema.paperVersion.id, schema.paperReview.paperVersionId))
			.innerJoin(schema.paper, eq(schema.paper.id, schema.paperVersion.paperId))
			.innerJoin(schema.delegation, eq(schema.delegation.id, schema.paper.delegationId))
			.where(
				and(
					eq(schema.delegation.conferenceId, conferenceId),
					inArray(schema.paperReview.statusAfter, ['ACCEPTED', 'CHANGES_REQUESTED'])
				)
			)
	]);
	return reviewFeedbackStatisticsOf({ rows, rateableReviews: rateable?.count ?? 0 });
}
