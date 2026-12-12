import { describe, expect, test } from 'vitest';
import { countsInPaperStatistics } from './paperStatistics';

describe('countsInPaperStatistics', () => {
	test('leaves out papers sent back without a review', () => {
		expect(countsInPaperStatistics('NOT_REVIEWED')).toBe(false);
	});

	test('counts every other status', () => {
		for (const status of ['DRAFT', 'SUBMITTED', 'REVISED', 'CHANGES_REQUESTED', 'ACCEPTED']) {
			expect(countsInPaperStatistics(status)).toBe(true);
		}
	});
});
