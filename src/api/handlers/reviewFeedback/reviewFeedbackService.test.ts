import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/private', () => ({ CERTIFICATE_SECRET: 'test-secret' }));
vi.mock('#api/db/db', () => ({ db: {} }));
vi.mock('#api/pubsub', () => ({ paperReviewPubsub: {} }));

const {
	rateDecisionOf,
	ratingGroupOf,
	reviewFeedbackStatisticsOf,
	reviewFeedbackTagsSchema,
	reviewRatingSchema,
	surveyStateOf
} = await import('./reviewFeedbackService');
const { reviewerCodeOf, reviewerKeyOf, weekOf } = await import('./reviewerKey');

type Row = Parameters<typeof ratingGroupOf>[0]['rows'][number];

const week = new Date('2026-12-14T00:00:00Z');
const row = (reviewerKey: string, rating: number, extra: Partial<Row> = {}): Row => ({
	reviewerKey,
	rating,
	tags: [],
	reviewOutcome: 'ACCEPTED',
	paperType: 'POSITION_PAPER',
	week,
	...extra
});

describe('reviewerKeyOf', () => {
	it('is stable for a reviewer within a conference and differs across conferences', async () => {
		const a = await reviewerKeyOf({ secret: 's', conferenceId: 'c1', reviewerId: 'u1' });
		expect(a).toMatch(/^[0-9a-f]{64}$/);
		expect(await reviewerKeyOf({ secret: 's', conferenceId: 'c1', reviewerId: 'u1' })).toBe(a);
		expect(await reviewerKeyOf({ secret: 's', conferenceId: 'c2', reviewerId: 'u1' })).not.toBe(a);
		expect(await reviewerKeyOf({ secret: 's', conferenceId: 'c1', reviewerId: 'u2' })).not.toBe(a);
	});

	it('depends on the secret, so the database alone cannot be matched against user ids', async () => {
		const a = await reviewerKeyOf({ secret: 's', conferenceId: 'c1', reviewerId: 'u1' });
		const b = await reviewerKeyOf({ secret: 'other', conferenceId: 'c1', reviewerId: 'u1' });
		expect(a).not.toBe(b);
		expect(a).not.toContain('u1');
	});

	it('is shown as a short code', () => {
		expect(reviewerCodeOf('3f9a1cdeadbeef')).toBe('R-3F9A1C');
	});
});

describe('weekOf', () => {
	it('keeps only the Monday of the week, in UTC', () => {
		expect(weekOf(new Date('2026-12-17T15:42:00Z')).toISOString()).toBe('2026-12-14T00:00:00.000Z');
		expect(weekOf(new Date('2026-12-14T00:00:01Z')).toISOString()).toBe('2026-12-14T00:00:00.000Z');
		expect(weekOf(new Date('2026-12-20T23:59:59Z')).toISOString()).toBe('2026-12-14T00:00:00.000Z');
	});
});

describe('argument schemas', () => {
	it('takes ratings 1 to 5 only', () => {
		expect(reviewRatingSchema.safeParse(1).success).toBe(true);
		expect(reviewRatingSchema.safeParse(5).success).toBe(true);
		expect(reviewRatingSchema.safeParse(0).success).toBe(false);
		expect(reviewRatingSchema.safeParse(6).success).toBe(false);
		expect(reviewRatingSchema.safeParse(2.5).success).toBe(false);
	});

	it('takes at least one known tag and drops repeats', () => {
		expect(reviewFeedbackTagsSchema.safeParse([]).success).toBe(false);
		expect(reviewFeedbackTagsSchema.safeParse(['NICE']).success).toBe(false);
		expect(reviewFeedbackTagsSchema.parse(['CLEAR', 'CLEAR', 'TOO_HARSH'])).toEqual([
			'CLEAR',
			'TOO_HARSH'
		]);
	});
});

describe('ratingGroupOf', () => {
	it('hides average and distribution below the minimum', () => {
		expect(ratingGroupOf({ rows: [row('a', 5), row('a', 4)] })).toEqual({
			count: 2,
			shown: false,
			average: null,
			distribution: null
		});
	});

	it('gives average and distribution from the minimum on', () => {
		expect(ratingGroupOf({ rows: [row('a', 5), row('a', 4), row('a', 2)] })).toEqual({
			count: 3,
			shown: true,
			average: 3.67,
			distribution: [0, 1, 0, 1, 1]
		});
	});

	it('hides a breakdown group made of one reviewer only', () => {
		const rows = [row('a', 5), row('a', 4), row('a', 2)];
		expect(ratingGroupOf({ rows, minReviewers: 2 }).shown).toBe(false);
		expect(ratingGroupOf({ rows: [...rows, row('b', 1)], minReviewers: 2 }).shown).toBe(true);
	});
});

describe('reviewFeedbackStatisticsOf', () => {
	const rows = [
		row('aaaaaa11', 5, { tags: ['CLEAR', 'SPECIFIC'] }),
		row('aaaaaa11', 4, { tags: ['CLEAR'] }),
		row('aaaaaa11', 5, { reviewOutcome: 'CHANGES_REQUESTED', tags: ['ACTIONABLE'] }),
		row('bbbbbb22', 2, { reviewOutcome: 'CHANGES_REQUESTED', tags: ['TOO_HARSH'] }),
		row('bbbbbb22', 1, { reviewOutcome: 'CHANGES_REQUESTED', paperType: 'WORKING_PAPER' }),
		row('bbbbbb22', 3, { reviewOutcome: 'CHANGES_REQUESTED', tags: ['TOO_HARSH', 'CLEAR'] }),
		row('cccccc33', 4)
	];
	const stats = reviewFeedbackStatisticsOf({ rows, rateableReviews: 14 });

	it('sums everything up with tags most given first', () => {
		expect(stats.overall).toMatchObject({ count: 7, shown: true, average: 3.43 });
		expect(stats.overall.distribution).toEqual([1, 1, 1, 2, 2]);
		expect(stats.rateableReviews).toBe(14);
		expect(stats.tags[0]).toEqual({ tag: 'CLEAR', count: 3 });
		expect(stats.tags.find((entry) => entry.tag === 'TOO_HARSH')?.count).toBe(2);
	});

	it('lists reviewers by code, those shown first, best average first; the small ones by size only', () => {
		expect(stats.reviewers.map((reviewer) => reviewer.code)).toEqual([
			'R-AAAAAA',
			'R-BBBBBB',
			'R-CCCCCC'
		]);
		expect(stats.reviewers[0]).toMatchObject({
			count: 3,
			average: 4.67,
			topTags: ['CLEAR', 'SPECIFIC', 'ACTIONABLE']
		});
		expect(stats.reviewers[2]).toEqual({
			code: 'R-CCCCCC',
			count: 1,
			shown: false,
			average: null,
			distribution: null,
			topTags: []
		});
	});

	it('breaks down by outcome, paper type and week only where two reviewers and the minimum meet', () => {
		const accepted = stats.byOutcome.find((group) => group.outcome === 'ACCEPTED');
		const changes = stats.byOutcome.find((group) => group.outcome === 'CHANGES_REQUESTED');
		// a's two and c's one: three ratings of two reviewers
		expect(accepted).toMatchObject({ count: 3, shown: true, average: 4.33 });
		expect(changes).toMatchObject({ count: 4, shown: true, average: 2.75 });
		const working = stats.byPaperType.find((group) => group.paperType === 'WORKING_PAPER');
		expect(working).toMatchObject({ count: 1, shown: false, average: null });
		expect(stats.byWeek).toHaveLength(1);
		expect(stats.byWeek[0]).toMatchObject({ count: 7, shown: true });
	});

	it('shows nothing but sizes while there are too few ratings', () => {
		const few = reviewFeedbackStatisticsOf({ rows: rows.slice(0, 2), rateableReviews: 2 });
		expect(few.overall).toMatchObject({ count: 2, shown: false, average: null });
		expect(few.tags).toEqual([]);
		expect(few.reviewers[0]).toMatchObject({ count: 2, shown: false, topTags: [] });
	});
});

describe('rateDecisionOf', () => {
	it('answers the outcome of a review with feedback', () => {
		expect(rateDecisionOf({ surveyOn: true, outcome: 'ACCEPTED' })).toEqual({
			refusal: null,
			outcome: 'ACCEPTED'
		});
		expect(rateDecisionOf({ surveyOn: true, outcome: 'CHANGES_REQUESTED' }).refusal).toBeNull();
	});

	it('refuses while the conference switched the survey off', () => {
		expect(rateDecisionOf({ surveyOn: false, outcome: 'ACCEPTED' })).toEqual({
			refusal: 'SURVEY_OFF'
		});
	});

	it('refuses reviews without feedback', () => {
		expect(rateDecisionOf({ surveyOn: true, outcome: 'NOT_REVIEWED' })).toEqual({
			refusal: 'NOT_RATEABLE'
		});
		expect(rateDecisionOf({ surveyOn: true, outcome: null })).toEqual({
			refusal: 'NOT_RATEABLE'
		});
	});
});

describe('surveyStateOf', () => {
	it('asks about a review with feedback that was not rated', () => {
		expect(surveyStateOf({ surveyOn: true, outcome: 'ACCEPTED', rated: false })).toBe('OPEN');
	});

	it('says RATED once rated, also after the survey was switched off', () => {
		expect(surveyStateOf({ surveyOn: true, outcome: 'ACCEPTED', rated: true })).toBe('RATED');
		expect(surveyStateOf({ surveyOn: false, outcome: 'ACCEPTED', rated: true })).toBe('RATED');
	});

	it('does not ask while switched off or without feedback', () => {
		expect(surveyStateOf({ surveyOn: false, outcome: 'ACCEPTED', rated: false })).toBe('NOT_ASKED');
		expect(surveyStateOf({ surveyOn: true, outcome: 'NOT_REVIEWED', rated: false })).toBe(
			'NOT_ASKED'
		);
	});
});
