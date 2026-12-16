import type * as schema from '#api/db/schema/index';
import {
	REVIEWER_AVERAGE_BINS,
	REVIEWER_SPREAD_MIN_RATINGS,
	REVIEWER_SPREAD_MIN_REVIEWERS,
	REVIEW_FEEDBACK_MIN_COUNT,
	REVIEW_FEEDBACK_TAGS,
	type ReviewFeedbackTag
} from '#lib/helpers/reviewFeedback';

/**
 * The statistics of the ratings of a conference's reviews (`docs/architecture/review-feedback.md`):
 * plain functions over the rows, so they are unit tested. Nothing here names a reviewer: they only
 * group ratings for the spread between reviewers.
 */

export type ReviewFeedbackRow = Pick<
	typeof schema.reviewFeedback.$inferSelect,
	'reviewerId' | 'rating' | 'tags' | 'reviewOutcome' | 'paperType' | 'week'
>;

type Distribution = [number, number, number, number, number];

/** A group of ratings: its size, and average and distribution once it is large enough. */
export interface RatingGroup {
	count: number;
	/** False while too few ratings (or reviewers) are in it, or showing it would give one away. */
	shown: boolean;
	average: number | null;
	distribution: Distribution | null;
}

/** Location and spread of a set of ratings. */
export interface RatingSummary {
	average: number;
	median: number;
	/** Sample standard deviation; 0 for a single rating. */
	standardDeviation: number;
	lowerQuartile: number;
	upperQuartile: number;
}

/** How far the reviewers' averages lie apart; null values while `shown` is false. */
export interface ReviewerSpread {
	/** Reviewers with at least `REVIEWER_SPREAD_MIN_RATINGS` ratings: only they count. */
	reviewers: number;
	shown: boolean;
	/** Standard deviation of the reviewers' averages. */
	averageSpread: number | null;
	lowestAverage: number | null;
	highestAverage: number | null;
	/** How many reviewers' averages fall into each of `REVIEWER_AVERAGE_BINS`. */
	averageHistogram: number[] | null;
	/**
	 * The share of the ratings' variance that lies between reviewers (ICC(1), one-way random
	 * effects, 0 to 1): 0 when it does not matter who reviewed, 1 when only that matters.
	 */
	reviewerEffect: number | null;
}

export interface ReviewFeedbackStatistics {
	minCount: number;
	/** Reviews of the conference with feedback an author could rate (ACCEPTED, CHANGES_REQUESTED). */
	rateableReviews: number;
	/**
	 * Of those, the ones rated: the response rate's numerator. Not the number of ratings, which
	 * outlive their reviews (a deleted paper keeps its anonymous rating).
	 */
	ratedReviews: number;
	overall: RatingGroup & { summary: RatingSummary | null };
	tags: { tag: ReviewFeedbackTag; count: number }[];
	reviewerSpread: ReviewerSpread;
	byOutcome: ({ outcome: string } & RatingGroup)[];
	byPaperType: ({ paperType: string } & RatingGroup)[];
	byWeek: ({ week: Date } & RatingGroup)[];
}

const round = (value: number) => Math.round(value * 100) / 100;

const meanOf = (values: readonly number[]) =>
	values.reduce((sum, value) => sum + value, 0) / values.length;

/** The `p`-quantile (0 to 1) of sorted values, interpolating linearly between neighbours. */
function quantileOf({ sorted, p }: { sorted: readonly number[]; p: number }) {
	const position = (sorted.length - 1) * p;
	const below = Math.floor(position);
	const above = Math.ceil(position);
	return sorted[below] + (sorted[above] - sorted[below]) * (position - below);
}

/** Sample standard deviation (n - 1); 0 for fewer than two values. */
function standardDeviationOf(values: readonly number[]) {
	if (values.length < 2) return 0;
	const mean = meanOf(values);
	const squares = values.reduce((sum, value) => sum + (value - mean) ** 2, 0);
	return Math.sqrt(squares / (values.length - 1));
}

/** Average, median, standard deviation and quartiles of at least one rating, rounded to 0.01. */
export function ratingSummaryOf(ratings: readonly number[]): RatingSummary {
	const sorted = [...ratings].sort((a, b) => a - b);
	return {
		average: round(meanOf(sorted)),
		median: round(quantileOf({ sorted, p: 0.5 })),
		standardDeviation: round(standardDeviationOf(sorted)),
		lowerQuartile: round(quantileOf({ sorted, p: 0.25 })),
		upperQuartile: round(quantileOf({ sorted, p: 0.75 }))
	};
}

function distributionOf(rows: readonly ReviewFeedbackRow[]): Distribution {
	const distribution: Distribution = [0, 0, 0, 0, 0];
	for (const row of rows) distribution[row.rating - 1] += 1;
	return distribution;
}

function reviewerCountOf(rows: readonly ReviewFeedbackRow[]) {
	return new Set(rows.flatMap((row) => (row.reviewerId ? [row.reviewerId] : []))).size;
}

const hiddenGroup = (count: number): RatingGroup => ({
	count,
	shown: false,
	average: null,
	distribution: null
});

/**
 * The size of a group, and its average and distribution when they cannot single anybody out: at
 * least `minCount` ratings, and (for breakdowns) of at least `minReviewers` reviewers.
 */
export function ratingGroupOf({
	rows,
	minCount = REVIEW_FEEDBACK_MIN_COUNT,
	minReviewers = 0
}: {
	rows: readonly ReviewFeedbackRow[];
	minCount?: number;
	minReviewers?: number;
}): RatingGroup {
	if (rows.length < minCount || reviewerCountOf(rows) < minReviewers) {
		return hiddenGroup(rows.length);
	}
	return {
		count: rows.length,
		shown: true,
		average: round(meanOf(rows.map((row) => row.rating))),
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

/**
 * Splits rows into groups and rates each (`ratingGroupOf`), then hides more groups while the
 * hidden ones could be worked out: the overall figures minus the shown groups give the hidden
 * groups' ratings, so they must together pass the same bar as a group. Hides the smallest shown
 * group first; counts stay.
 */
export function partitionOf<Key>({
	rows,
	keyOf,
	minCount,
	minReviewers
}: {
	rows: readonly ReviewFeedbackRow[];
	keyOf: (row: ReviewFeedbackRow) => Key;
	minCount: number;
	minReviewers: number;
}) {
	const groups = [...groupBy(rows, keyOf)].map(([key, group]) => ({
		key,
		rows: group,
		stats: ratingGroupOf({ rows: group, minCount, minReviewers })
	}));
	for (;;) {
		const hiddenRows = groups.filter((group) => !group.stats.shown).flatMap((group) => group.rows);
		if (
			hiddenRows.length === 0 ||
			ratingGroupOf({ rows: hiddenRows, minCount, minReviewers }).shown
		) {
			return groups;
		}
		const smallest = groups
			.filter((group) => group.stats.shown)
			.sort((a, b) => a.rows.length - b.rows.length)
			.at(0);
		if (!smallest) return groups;
		smallest.stats = hiddenGroup(smallest.rows.length);
	}
}

/**
 * ICC(1) of ratings grouped by reviewer (one-way random effects, groups of unequal size): the
 * variance between the groups' means over the whole variance, clamped to 0..1. 0 when no rating
 * differs from another.
 */
export function reviewerEffectOf(groups: readonly (readonly number[])[]) {
	const all = groups.flat();
	const total = all.length;
	const grandMean = meanOf(all);
	const betweenSquares = groups.reduce(
		(sum, group) => sum + group.length * (meanOf(group) - grandMean) ** 2,
		0
	);
	const withinSquares = groups.reduce(
		(sum, group) => sum + group.reduce((inner, value) => inner + (value - meanOf(group)) ** 2, 0),
		0
	);
	const betweenMean = betweenSquares / (groups.length - 1);
	const withinMean = withinSquares / (total - groups.length);
	const typicalSize =
		(total - groups.reduce((sum, group) => sum + group.length ** 2, 0) / total) /
		(groups.length - 1);
	const denominator = betweenMean + (typicalSize - 1) * withinMean;
	if (denominator <= 0) return 0;
	return round(Math.min(1, Math.max(0, (betweenMean - withinMean) / denominator)));
}

function binOf(average: number) {
	const index = REVIEWER_AVERAGE_BINS.findIndex((bin) => average < bin.to);
	return index === -1 ? REVIEWER_AVERAGE_BINS.length - 1 : index;
}

/**
 * How far reviewers differ: over reviewers with at least `minRatings` ratings, shown once there
 * are `minReviewers` of them, so no figure stands for one or two people.
 */
export function reviewerSpreadOf({
	rows,
	minRatings = REVIEWER_SPREAD_MIN_RATINGS,
	minReviewers = REVIEWER_SPREAD_MIN_REVIEWERS
}: {
	rows: readonly ReviewFeedbackRow[];
	minRatings?: number;
	minReviewers?: number;
}): ReviewerSpread {
	const groups = [
		...groupBy(
			rows.filter((row) => row.reviewerId !== null),
			(row) => row.reviewerId
		).values()
	]
		.map((group) => group.map((row) => row.rating))
		.filter((ratings) => ratings.length >= minRatings);
	if (groups.length < minReviewers) {
		return {
			reviewers: groups.length,
			shown: false,
			averageSpread: null,
			lowestAverage: null,
			highestAverage: null,
			averageHistogram: null,
			reviewerEffect: null
		};
	}
	const averages = groups.map(meanOf);
	const histogram = REVIEWER_AVERAGE_BINS.map(() => 0);
	for (const average of averages) histogram[binOf(average)] += 1;
	return {
		reviewers: groups.length,
		shown: true,
		averageSpread: round(standardDeviationOf(averages)),
		lowestAverage: round(Math.min(...averages)),
		highestAverage: round(Math.max(...averages)),
		averageHistogram: histogram,
		reviewerEffect: reviewerEffectOf(groups)
	};
}

function tagCountsOf(rows: readonly ReviewFeedbackRow[]) {
	const counts = new Map<ReviewFeedbackTag, number>();
	for (const row of rows) for (const tag of row.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
	return REVIEW_FEEDBACK_TAGS.map((tag) => ({ tag, count: counts.get(tag) ?? 0 }))
		.filter((entry) => entry.count > 0)
		.sort((a, b) => b.count - a.count);
}

/**
 * The statistics of a conference's ratings: overall figures and tags from `minCount` ratings on,
 * the spread between reviewers (`reviewerSpreadOf`), and breakdowns by outcome, paper type and
 * week whose groups need two reviewers and must not give a hidden group away (`partitionOf`).
 */
export function reviewFeedbackStatisticsOf({
	rows,
	rateableReviews,
	ratedReviews,
	minCount = REVIEW_FEEDBACK_MIN_COUNT
}: {
	rows: readonly ReviewFeedbackRow[];
	rateableReviews: number;
	ratedReviews: number;
	minCount?: number;
}): ReviewFeedbackStatistics {
	const breakdown = { rows, minCount, minReviewers: 2 };
	const overall = ratingGroupOf({ rows, minCount });
	return {
		minCount,
		rateableReviews,
		ratedReviews,
		overall: {
			...overall,
			summary: overall.shown ? ratingSummaryOf(rows.map((row) => row.rating)) : null
		},
		tags: overall.shown ? tagCountsOf(rows) : [],
		reviewerSpread: reviewerSpreadOf({ rows }),
		byOutcome: partitionOf({ ...breakdown, keyOf: (row) => row.reviewOutcome })
			.map(({ key, stats }) => ({ outcome: key, ...stats }))
			.sort((a, b) => a.outcome.localeCompare(b.outcome)),
		byPaperType: partitionOf({ ...breakdown, keyOf: (row) => row.paperType })
			.map(({ key, stats }) => ({ paperType: key, ...stats }))
			.sort((a, b) => a.paperType.localeCompare(b.paperType)),
		byWeek: partitionOf({ ...breakdown, keyOf: (row) => row.week.getTime() })
			.map(({ key, stats }) => ({ week: new Date(key), ...stats }))
			.sort((a, b) => a.week.getTime() - b.week.getTime())
	};
}
