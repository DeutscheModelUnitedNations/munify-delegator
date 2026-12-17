import { and, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '#api/db/db';
import * as schema from '#api/db/schema/index';
import { paperReviewPubsub } from '#api/pubsub';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';
import { reviewFeedbackStatisticsOf } from './reviewFeedbackStatistics';
import {
	REVIEW_FEEDBACK_TAGS,
	isRateableOutcome,
	weekOf,
	type ReviewFeedbackTag
} from '#lib/helpers/reviewFeedback';

/**
 * Authors rate how helpful a review was, anonymously (`docs/architecture/review-feedback.md`).
 * A rating row names no review, paper or author: only the conference, the reviewer (for the spread
 * between reviewers, never shown), the week, the review's outcome and the paper's type. The review
 * is marked as rated in a row of its own (`reviewFeedbackReceipt`) that says nothing about the
 * rating.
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
				reviewerId: review.reviewerId,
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
 * Adds the tags to a rating that has none yet, of the review the caller just rated (its scope from
 * `ratingScopeOfReview`, the caller checked by the resolver): the rating must lie in that review's
 * conference and be about its reviewer, so a rating id alone (a reviewer's data export lists
 * them) tags nothing else. CONFLICT once it has tags: they are given once, like the rating.
 */
export async function addReviewFeedbackTags({
	feedbackId,
	scope,
	tags
}: {
	feedbackId: string;
	scope: { conferenceId: string; reviewerId: string };
	tags: ReviewFeedbackTag[];
}) {
	const updated = await db
		.update(schema.reviewFeedback)
		.set({ tags })
		.where(
			and(
				eq(schema.reviewFeedback.id, feedbackId),
				eq(schema.reviewFeedback.conferenceId, scope.conferenceId),
				eq(schema.reviewFeedback.reviewerId, scope.reviewerId),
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

/**
 * Where the rating of a review lies: its conference and reviewer, for the tags of that rating.
 * Undefined unless the review was rated.
 */
export async function ratingScopeOfReview(reviewId: string) {
	const review = await db.query.paperReview.findFirst({
		where: { id: reviewId },
		columns: { reviewerId: true },
		with: {
			paperVersion: {
				columns: {},
				with: {
					paper: { columns: {}, with: { delegation: { columns: { conferenceId: true } } } }
				}
			}
		}
	});
	if (!review || !(await ratedReviewIds([reviewId])).has(reviewId)) return undefined;
	return {
		conferenceId: review.paperVersion.paper.delegation.conferenceId,
		reviewerId: review.reviewerId
	};
}

/** Every review of a conference with its outcome. */
function reviewsOfConference(conferenceId: string) {
	return db
		.select({ id: schema.paperReview.id, statusAfter: schema.paperReview.statusAfter })
		.from(schema.paperReview)
		.innerJoin(schema.paperVersion, eq(schema.paperVersion.id, schema.paperReview.paperVersionId))
		.innerJoin(schema.paper, eq(schema.paper.id, schema.paperVersion.paperId))
		.innerJoin(schema.delegation, eq(schema.delegation.id, schema.paper.delegationId))
		.where(eq(schema.delegation.conferenceId, conferenceId));
}

/** Announces every review of a conference, whose survey state follows the conference's switch. */
export async function announceReviewsOfConference(conferenceId: string) {
	const reviews = await reviewsOfConference(conferenceId);
	if (reviews.length > 0) paperReviewPubsub.updated(reviews.map((review) => review.id));
}

/** The ratings of a conference and how many of its reviews could be rated. */
export async function reviewFeedbackStatisticsOfConference(conferenceId: string) {
	const [rows, reviews] = await Promise.all([
		db
			.select({
				reviewerId: schema.reviewFeedback.reviewerId,
				rating: schema.reviewFeedback.rating,
				tags: schema.reviewFeedback.tags,
				reviewOutcome: schema.reviewFeedback.reviewOutcome,
				paperType: schema.reviewFeedback.paperType,
				week: schema.reviewFeedback.week
			})
			.from(schema.reviewFeedback)
			.where(eq(schema.reviewFeedback.conferenceId, conferenceId)),
		reviewsOfConference(conferenceId)
	]);
	const rateable = reviews
		.filter((review) => review.statusAfter !== null && isRateableOutcome(review.statusAfter))
		.map((review) => review.id);
	const rated = await ratedReviewIds(rateable);
	return reviewFeedbackStatisticsOf({
		rows,
		rateableReviews: rateable.length,
		ratedReviews: rated.size
	});
}
