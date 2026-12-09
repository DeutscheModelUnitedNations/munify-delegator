import { describe, expect, it } from 'vitest';
import {
	fileNameOf,
	guardianSheetPath,
	guardianSheetsPath,
	guardianSheetsRequest,
	MAX_SHEETS_PER_DOWNLOAD
} from './guardianSheetDownload';

describe('guardianSheetPath', () => {
	it('is the route rendering the sheet', () => {
		expect(guardianSheetPath({ conferenceId: 'c1', sheetId: 's1' })).toBe(
			'/dashboard/c1/documents/guardian-sheet/s1'
		);
	});
});

describe('guardianSheetsPath and guardianSheetsRequest', () => {
	const requestOf = (path: string) =>
		guardianSheetsRequest(new URL(path, 'https://x').searchParams);

	it('name the sheets and, when asked, every page', () => {
		const path = guardianSheetsPath({ conferenceId: 'c1', sheetIds: ['s1', 's2'] });
		expect(path).toBe('/dashboard/c1/documents/guardian-sheets?sheet=s1&sheet=s2');
		expect(requestOf(path)).toEqual({ sheetIds: ['s1', 's2'], allPages: false });
		expect(
			requestOf(guardianSheetsPath({ conferenceId: 'c1', sheetIds: ['s1', 's1'], allPages: true }))
		).toEqual({ sheetIds: ['s1'], allPages: true });
	});

	it('refuses none and too many', () => {
		expect(requestOf('/x?sheet=')).toBeUndefined();
		const many = Array.from({ length: MAX_SHEETS_PER_DOWNLOAD + 1 }, (_, index) => `s${index}`);
		expect(requestOf(guardianSheetsPath({ conferenceId: 'c1', sheetIds: many }))).toBeUndefined();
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
