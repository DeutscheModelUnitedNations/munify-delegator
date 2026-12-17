import { describe, expect, it } from 'vitest';
import { reviewFormCollapsed } from './reviewFormCollapsed';

const STATUSES = ['SUBMITTED', 'REVISED', 'CHANGES_REQUESTED', 'NOT_REVIEWED', 'ACCEPTED'] as const;

describe('reviewFormCollapsed', () => {
	it('folds the form away on an accepted paper', () => {
		expect(
			reviewFormCollapsed({
				currentStatus: 'ACCEPTED',
				reviewedHere: false,
				hasOwnDraft: false,
				opened: false
			})
		).toBe(true);
	});

	it('shows the form once the reviewer opened it', () => {
		expect(
			reviewFormCollapsed({
				currentStatus: 'ACCEPTED',
				reviewedHere: false,
				hasOwnDraft: false,
				opened: true
			})
		).toBe(false);
	});

	it('shows the form while the reviewer has a draft of their own', () => {
		expect(
			reviewFormCollapsed({
				currentStatus: 'ACCEPTED',
				reviewedHere: false,
				hasOwnDraft: true,
				opened: false
			})
		).toBe(false);
	});

	it.each(['SUBMITTED', 'REVISED', 'CHANGES_REQUESTED', 'NOT_REVIEWED'] as const)(
		'shows the form on a %s paper',
		(currentStatus) => {
			expect(
				reviewFormCollapsed({
					currentStatus,
					reviewedHere: false,
					hasOwnDraft: false,
					opened: false
				})
			).toBe(false);
		}
	);

	it.each(STATUSES)('folds the form right after a review went out (%s)', (currentStatus) => {
		expect(
			reviewFormCollapsed({ currentStatus, reviewedHere: true, hasOwnDraft: false, opened: false })
		).toBe(true);
	});

	it('shows the form after a review once the reviewer asked for another one', () => {
		expect(
			reviewFormCollapsed({
				currentStatus: 'CHANGES_REQUESTED',
				reviewedHere: true,
				hasOwnDraft: false,
				opened: true
			})
		).toBe(false);
	});

	it('shows the form after a review while a draft of their own is there again', () => {
		expect(
			reviewFormCollapsed({
				currentStatus: 'CHANGES_REQUESTED',
				reviewedHere: true,
				hasOwnDraft: true,
				opened: false
			})
		).toBe(false);
	});
});
