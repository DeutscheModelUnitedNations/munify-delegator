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

/** The Monday (UTC) of the week `date` falls in, at midnight: all a rating keeps of its time. */
export function weekOf(date: Date) {
	const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
	const sinceMonday = (day.getUTCDay() + 6) % 7;
	day.setUTCDate(day.getUTCDate() - sinceMonday);
	return day;
}

/** Ratings a reviewer needs before their average counts in the spread between reviewers. */
export const REVIEWER_SPREAD_MIN_RATINGS = 3;

/** Reviewers (each with enough ratings) needed before the spread between them is shown. */
export const REVIEWER_SPREAD_MIN_REVIEWERS = 3;

/** The bins of the reviewers' averages: half points from 1 to 5, each `[from, to)`, the last closed. */
export const REVIEWER_AVERAGE_BINS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5].map((from) => ({
	from,
	to: from + 0.5
}));

/**
 * How strongly the rating depends on who reviewed (the share of the variance between reviewers,
 * `reviewerEffect`): below 5 % the feedback is about equally helpful whoever wrote it, from 15 %
 * on it depends clearly on the reviewer.
 */
export function reviewerEffectBand(effect: number) {
	if (effect < 0.05) return 'UNIFORM' as const;
	if (effect < 0.15) return 'MODERATE' as const;
	return 'STRONG' as const;
}
