import { describe, expect, it } from 'vitest';
import { fileNameOf, guardianSheetPath } from './guardianSheetDownload';

describe('guardianSheetPath', () => {
	it('is the route rendering the sheet', () => {
		expect(guardianSheetPath({ conferenceId: 'c1', sheetId: 's1' })).toBe(
			'/dashboard/c1/documents/guardian-sheet/s1'
		);
	});
});

describe('fileNameOf', () => {
	it('reads the encoded file name', () => {
		expect(
			fileNameOf(`attachment; filename*=UTF-8''${encodeURIComponent('Einverständnis - Lina.pdf')}`)
		).toBe('Einverständnis - Lina.pdf');
	});

	it('is nothing without one, or when it does not decode', () => {
		expect(fileNameOf(null)).toBeUndefined();
		expect(fileNameOf('attachment')).toBeUndefined();
		expect(fileNameOf("attachment; filename*=UTF-8''%E0%A4%A")).toBeUndefined();
	});
});
