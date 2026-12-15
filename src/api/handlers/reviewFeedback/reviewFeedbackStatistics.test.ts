import { describe, expect, it } from 'vitest';
import {
	partitionOf,
	ratingGroupOf,
	ratingSummaryOf,
	reviewFeedbackStatisticsOf,
	reviewerEffectOf,
	reviewerSpreadOf,
	type ReviewFeedbackRow
} from './reviewFeedbackStatistics';

const week = new Date('2026-12-14T00:00:00Z');
const row = (
	reviewerId: string | null,
	rating: number,
	extra: Partial<ReviewFeedbackRow> = {}
): ReviewFeedbackRow => ({
	reviewerId,
	rating,
	tags: [],
	reviewOutcome: 'ACCEPTED',
	paperType: 'POSITION_PAPER',
	week,
	...extra
});
const ratingsOf = (reviewerId: string, ratings: number[], extra: Partial<ReviewFeedbackRow> = {}) =>
	ratings.map((rating) => row(reviewerId, rating, extra));

describe('ratingSummaryOf', () => {
	it('gives average, median, sample standard deviation and quartiles', () => {
		expect(ratingSummaryOf([5, 1, 4, 2, 3])).toEqual({
			average: 3,
			median: 3,
			standardDeviation: 1.58,
			lowerQuartile: 2,
			upperQuartile: 4
		});
	});

	it('interpolates between neighbours for an even count', () => {
		expect(ratingSummaryOf([1, 2, 3, 4])).toMatchObject({
			median: 2.5,
			lowerQuartile: 1.75,
			upperQuartile: 3.25
		});
	});

	it('has no spread for a single rating', () => {
		expect(ratingSummaryOf([4])).toEqual({
			average: 4,
			median: 4,
			standardDeviation: 0,
			lowerQuartile: 4,
			upperQuartile: 4
		});
	});
});

describe('ratingGroupOf', () => {
	it('shows average and distribution from the minimum on', () => {
		expect(ratingGroupOf({ rows: [row('a', 5), row('a', 4), row('b', 3)] })).toEqual({
			count: 3,
			shown: true,
			average: 4,
			distribution: [0, 0, 1, 1, 1]
		});
	});

	it('keeps only the size below the minimum or with too few reviewers', () => {
		expect(ratingGroupOf({ rows: [row('a', 5), row('b', 4)] })).toEqual({
			count: 2,
			shown: false,
			average: null,
			distribution: null
		});
		expect(ratingGroupOf({ rows: ratingsOf('a', [5, 4, 3]), minReviewers: 2 }).shown).toBe(false);
	});

	it('does not count ratings of deleted accounts as a reviewer', () => {
		expect(
			ratingGroupOf({ rows: [row('a', 5), row(null, 4), row(null, 3)], minReviewers: 2 }).shown
		).toBe(false);
	});
});

describe('partitionOf', () => {
	const shownKeys = (groups: ReturnType<typeof partitionOf<string>>) =>
		groups.filter((group) => group.stats.shown).map((group) => group.key);

	it('keeps groups shown when the hidden ones together pass the bar', () => {
		const groups = partitionOf({
			rows: [
				...ratingsOf('a', [5, 5], { paperType: 'POSITION_PAPER' }),
				...ratingsOf('b', [4, 3], { paperType: 'POSITION_PAPER' }),
				row('c', 2, { paperType: 'WORKING_PAPER' }),
				row('d', 1, { paperType: 'INTRODUCTION_PAPER' }),
				row('e', 3, { paperType: 'INTRODUCTION_PAPER' })
			],
			keyOf: (entry) => entry.paperType,
			minCount: 3,
			minReviewers: 2
		});
		// hidden: one working paper and two introductions, three ratings of three reviewers
		expect(shownKeys(groups)).toEqual(['POSITION_PAPER']);
	});

	it('hides a shown group when the overall figures would give a hidden one away', () => {
		const groups = partitionOf({
			rows: [
				...ratingsOf('a', [5, 4], { reviewOutcome: 'ACCEPTED' }),
				...ratingsOf('b', [3, 4], { reviewOutcome: 'ACCEPTED' }),
				row('c', 1, { reviewOutcome: 'CHANGES_REQUESTED' })
			],
			keyOf: (entry) => entry.reviewOutcome,
			minCount: 3,
			minReviewers: 2
		});
		expect(shownKeys(groups)).toEqual([]);
		for (const group of groups) expect(group.stats).toMatchObject({ average: null });
		expect(groups.map((group) => group.stats.count).sort()).toEqual([1, 4]);
	});

	it('hides the smallest shown group first', () => {
		const groups = partitionOf({
			rows: [
				...ratingsOf('a', [5, 5], { paperType: 'POSITION_PAPER' }),
				...ratingsOf('b', [4, 4], { paperType: 'POSITION_PAPER' }),
				...ratingsOf('c', [2, 3], { paperType: 'WORKING_PAPER' }),
				row('d', 3, { paperType: 'WORKING_PAPER' }),
				row('e', 1, { paperType: 'INTRODUCTION_PAPER' })
			],
			keyOf: (entry) => entry.paperType,
			minCount: 3,
			minReviewers: 2
		});
		expect(shownKeys(groups)).toEqual(['POSITION_PAPER']);
	});
});

describe('reviewerEffectOf', () => {
	it('is 0 when reviewers do not differ and 1 when only the reviewer matters', () => {
		expect(
			reviewerEffectOf([
				[1, 5],
				[1, 5],
				[1, 5]
			])
		).toBe(0);
		expect(
			reviewerEffectOf([
				[1, 1, 1],
				[5, 5, 5],
				[3, 3, 3]
			])
		).toBe(1);
	});

	it('is 0 when no rating differs from another', () => {
		expect(
			reviewerEffectOf([
				[3, 3],
				[3, 3]
			])
		).toBe(0);
	});

	it('measures the share of the variance between reviewers', () => {
		expect(
			reviewerEffectOf([
				[5, 4, 5],
				[2, 3, 2],
				[4, 4, 3]
			])
		).toBe(0.79);
	});
});

describe('reviewerSpreadOf', () => {
	it('stays hidden until enough reviewers have enough ratings, and says how many count', () => {
		const spread = reviewerSpreadOf({
			rows: [...ratingsOf('a', [5, 4, 5]), ...ratingsOf('b', [2, 3, 2]), ...ratingsOf('c', [4, 4])]
		});
		expect(spread).toEqual({
			reviewers: 2,
			shown: false,
			averageSpread: null,
			lowestAverage: null,
			highestAverage: null,
			averageHistogram: null,
			reviewerEffect: null
		});
	});

	it("describes how far the reviewers' averages lie apart, naming nobody", () => {
		const spread = reviewerSpreadOf({
			rows: [
				...ratingsOf('a', [5, 4, 5]),
				...ratingsOf('b', [2, 3, 2]),
				...ratingsOf('c', [4, 4, 3]),
				row(null, 1),
				row(null, 1),
				row(null, 1)
			]
		});
		expect(spread).toEqual({
			reviewers: 3,
			shown: true,
			averageSpread: 1.17,
			lowestAverage: 2.33,
			highestAverage: 4.67,
			averageHistogram: [0, 0, 1, 0, 0, 1, 0, 1],
			reviewerEffect: 0.79
		});
		expect(JSON.stringify(spread)).not.toMatch(/"[abc]"/);
	});

	it('puts an average of 5 into the last bin', () => {
		const spread = reviewerSpreadOf({
			rows: [
				...ratingsOf('a', [5, 5, 5]),
				...ratingsOf('b', [1, 1, 1]),
				...ratingsOf('c', [3, 3, 3])
			]
		});
		expect(spread.averageHistogram).toEqual([1, 0, 0, 0, 1, 0, 0, 1]);
	});
});

describe('reviewFeedbackStatisticsOf', () => {
	const rows = [
		...ratingsOf('a', [5, 4], { tags: ['CLEAR'] }),
		row('a', 5, { reviewOutcome: 'CHANGES_REQUESTED', tags: ['ACTIONABLE', 'CLEAR'] }),
		...ratingsOf('b', [2, 3], { reviewOutcome: 'CHANGES_REQUESTED', tags: ['TOO_HARSH'] }),
		row('b', 1, { reviewOutcome: 'CHANGES_REQUESTED' }),
		...ratingsOf('c', [4, 3])
	];
	const stats = reviewFeedbackStatisticsOf({ rows, rateableReviews: 12, ratedReviews: 7 });

	it('sums everything up, tags most given first', () => {
		expect(stats.overall).toMatchObject({ count: 8, shown: true, average: 3.38 });
		expect(stats.overall.distribution).toEqual([1, 1, 2, 2, 2]);
		expect(stats.overall.summary).toMatchObject({ median: 3.5, standardDeviation: 1.41 });
		expect(stats.rateableReviews).toBe(12);
		// one rated paper was deleted since: its rating counts, its review no longer does
		expect(stats.ratedReviews).toBe(7);
		expect(stats.tags[0]).toEqual({ tag: 'CLEAR', count: 3 });
		expect(stats.tags.find((entry) => entry.tag === 'TOO_HARSH')?.count).toBe(2);
	});

	it('names no reviewer anywhere', () => {
		expect(stats.reviewerSpread).toMatchObject({ reviewers: 2, shown: false });
		expect(JSON.stringify(stats)).not.toMatch(/"[abc]"/);
	});

	it('breaks down by outcome where two reviewers and the minimum meet', () => {
		const accepted = stats.byOutcome.find((group) => group.outcome === 'ACCEPTED');
		const changes = stats.byOutcome.find((group) => group.outcome === 'CHANGES_REQUESTED');
		expect(accepted).toMatchObject({ count: 4, shown: true, average: 4 });
		expect(changes).toMatchObject({ count: 4, shown: true, average: 2.75 });
		expect(stats.byWeek).toEqual([
			expect.objectContaining({ week, count: 8, shown: true, average: 3.38 })
		]);
	});

	it('shows nothing but sizes while there are too few ratings', () => {
		const few = reviewFeedbackStatisticsOf({
			rows: rows.slice(0, 2),
			rateableReviews: 2,
			ratedReviews: 2
		});
		expect(few.overall).toMatchObject({ count: 2, shown: false, average: null, summary: null });
		expect(few.tags).toEqual([]);
	});
});
