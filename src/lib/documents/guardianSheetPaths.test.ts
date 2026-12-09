import { describe, expect, it } from 'vitest';
import { guardianSheetPath } from './guardianSheetPaths';

describe('guardianSheetPath', () => {
	it('is the route rendering the sheet', () => {
		expect(guardianSheetPath({ conferenceId: 'c1', sheetId: 's1' })).toBe(
			'/dashboard/c1/documents/guardian-sheet/s1'
		);
	});
});
