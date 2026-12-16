import { describe, expect, it } from 'vitest';
import { newPaperPath, returningReview } from './noReviewNotice';

describe('returningReview', () => {
	it('picks the newest review that gave a reason', () => {
		const reviews = [
			{
				id: 'a',
				createdAt: '2026-11-01T10:00:00Z',
				statusAfter: 'NOT_REVIEWED',
				noReviewReason: 'OTHER' as const
			},
			{
				id: 'b',
				createdAt: '2026-11-03T10:00:00Z',
				statusAfter: 'NOT_REVIEWED',
				noReviewReason: 'DUPLICATE' as const
			},
			{
				id: 'c',
				createdAt: '2026-11-04T10:00:00Z',
				statusAfter: 'CHANGES_REQUESTED',
				noReviewReason: null
			}
		];
		expect(returningReview(reviews)?.id).toBe('b');
	});

	it('finds none without such a review', () => {
		expect(
			returningReview([{ createdAt: '2026-11-04T10:00:00Z', statusAfter: 'ACCEPTED' }])
		).toBeUndefined();
	});
});

describe('newPaperPath', () => {
	it('sends a paper on the wrong agenda item to a new one of its type', () => {
		expect(newPaperPath({ reason: 'WRONG_AGENDA_ITEM', type: 'POSITION_PAPER' })).toBe(
			'paperhub/newPaper?type=POSITION_PAPER'
		);
		expect(newPaperPath({ reason: 'WRONG_AGENDA_ITEM', type: 'WORKING_PAPER' })).toBe(
			'paperhub/newResolution'
		);
	});

	it('sends a paper of the wrong type to the paperhub to pick the right one', () => {
		expect(newPaperPath({ reason: 'WRONG_PAPER_TYPE', type: 'POSITION_PAPER' })).toBe('paperhub');
	});

	it('lets the other reasons hand the paper in again', () => {
		expect(newPaperPath({ reason: 'DUPLICATE', type: 'POSITION_PAPER' })).toBeUndefined();
		expect(newPaperPath({ reason: 'OTHER', type: 'POSITION_PAPER' })).toBeUndefined();
	});
});
