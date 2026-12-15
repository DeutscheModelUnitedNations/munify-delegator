/**
 * The survey below each review (`docs/architecture/review-feedback.md`): what the API, the schema
 * and the pages share. Labels are in `reviewFeedbackLabels.ts` (this module stays free of imports,
 * the database schema reads it).
 */

/** Why a review helped or not, offered as chips after the rating. Positive ones first. */
export const REVIEW_FEEDBACK_TAGS = [
	'CLEAR',
	'SPECIFIC',
	'ACTIONABLE',
	'ENCOURAGING',
	'TOO_SHORT',
	'HARD_TO_UNDERSTAND',
	'TOO_HARSH'
] as const;

export type ReviewFeedbackTag = (typeof REVIEW_FEEDBACK_TAGS)[number];

/** The scale: 1 (not helpful) to 5 (very helpful). */
export const REVIEW_RATINGS = [1, 2, 3, 4, 5] as const;

/**
 * Groups with fewer ratings show their size only, so no average can be traced to a single
 * author's or reviewer's few ratings.
 */
export const REVIEW_FEEDBACK_MIN_COUNT = 3;

/** Reviews that gave feedback to rate: not those sent back without a review (`NOT_REVIEWED`). */
export function isRateableOutcome(status: string) {
	return status === 'ACCEPTED' || status === 'CHANGES_REQUESTED';
}

/** Whether a tag says the review fell short. */
export function isCriticalTag(tag: ReviewFeedbackTag) {
	return tag === 'TOO_SHORT' || tag === 'HARD_TO_UNDERSTAND' || tag === 'TOO_HARSH';
}

/** The share of rateable reviews that were rated, in whole percent; null without any. */
export function responseRatePercent({ rated, rateable }: { rated: number; rateable: number }) {
	if (rateable <= 0) return null;
	return Math.min(100, Math.round((rated / rateable) * 100));
}

/** Each rating's share of the distribution in percent, for the bars of one row. */
export function distributionShares(distribution: readonly number[]) {
	const total = distribution.reduce((sum, count) => sum + count, 0);
	return distribution.map((count) => (total === 0 ? 0 : (count / total) * 100));
}
