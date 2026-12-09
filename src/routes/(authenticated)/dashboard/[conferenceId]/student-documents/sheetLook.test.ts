import { describe, expect, it } from 'vitest';
import { sheetLook } from './sheetLook';
import type { SheetProgress } from './studentProgress';

const onDay = (date: Date) => date.toISOString().slice(0, 10);
const downloadedAt = new Date('2026-12-01T10:00:00Z');

describe('sheetLook', () => {
	it('marks what waits on the student or the supervisor, and what is done', () => {
		const tones = (
			[
				{ state: 'NOT_NEEDED' },
				{ state: 'SIGN_FIRST' },
				{ state: 'NAMES_MISSING' },
				{ state: 'READY', sheetId: 's' },
				{ state: 'DONE' }
			] satisfies SheetProgress[]
		).map((sheet) => sheetLook({ sheet, onDay }).tone);
		expect(tones).toEqual(['neutral', 'neutral', 'warning', 'primary', 'success']);
	});

	it('says who printed a sheet, and when', () => {
		const label = (by: 'YOU' | 'STUDENT' | 'OTHER') =>
			sheetLook({ sheet: { state: 'DOWNLOADED', sheetId: 's', downloadedAt, by }, onDay }).label;
		const labels = [label('YOU'), label('STUDENT'), label('OTHER')];
		expect(new Set(labels).size).toBe(3);
		for (const text of labels) expect(text).toContain('2026-12-01');
	});
});
