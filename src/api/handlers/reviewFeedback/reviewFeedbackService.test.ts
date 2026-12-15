import { describe, expect, it, vi } from 'vitest';

vi.mock('#api/db/db', () => ({ db: {} }));
vi.mock('#api/pubsub', () => ({ paperReviewPubsub: {} }));

const { rateDecisionOf, reviewFeedbackTagsSchema, reviewRatingSchema, surveyStateOf } =
	await import('./reviewFeedbackService');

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
