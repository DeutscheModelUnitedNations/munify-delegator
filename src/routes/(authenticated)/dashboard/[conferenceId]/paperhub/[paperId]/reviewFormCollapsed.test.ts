import { describe, expect, it } from 'vitest';
import { reviewFormCollapsed } from './reviewFormCollapsed';

describe('reviewFormCollapsed', () => {
	it('folds the form away on an accepted paper', () => {
		expect(
			reviewFormCollapsed({ currentStatus: 'ACCEPTED', hasOwnDraft: false, opened: false })
		).toBe(true);
	});

	it('shows the form once the reviewer opened it', () => {
		expect(
			reviewFormCollapsed({ currentStatus: 'ACCEPTED', hasOwnDraft: false, opened: true })
		).toBe(false);
	});

	it('shows the form while the reviewer has a draft of their own', () => {
		expect(
			reviewFormCollapsed({ currentStatus: 'ACCEPTED', hasOwnDraft: true, opened: false })
		).toBe(false);
	});

	it.each(['SUBMITTED', 'REVISED', 'CHANGES_REQUESTED', 'NOT_REVIEWED'] as const)(
		'shows the form on a %s paper',
		(currentStatus) => {
			expect(reviewFormCollapsed({ currentStatus, hasOwnDraft: false, opened: false })).toBe(false);
		}
	);
});
