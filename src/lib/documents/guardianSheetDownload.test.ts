import { describe, expect, it } from 'vitest';
import { fileNameOf } from './guardianSheetDownload';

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
