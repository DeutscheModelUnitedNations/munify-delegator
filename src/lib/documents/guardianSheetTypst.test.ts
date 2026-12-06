import { describe, expect, it } from 'vitest';
import { guardianSheetToTypst } from './guardianSheetTypst';
import { guardianSheetInput } from './testContent';

describe('guardianSheetToTypst', () => {
	it('sets each document in full under its version, with the guardians’ text, escaped', () => {
		const source = guardianSheetToTypst(guardianSheetInput);
		expect(source).toContain('Einwilligung Bildnutzung');
		expect(source).toContain('Fassung 2 · abcdef01');
		expect(source).toContain('#heading(level: 2)[Einwilligung Bildnutzung]');
		expect(source).toContain('Hiermit willige ich ein');
		expect(source).toContain('Wir willigen ein \\#ernsthaft.');
	});

	it('puts each guardian’s name above their column on the last page', () => {
		const source = guardianSheetToTypst(guardianSheetInput);
		expect(source).toContain('counter(page).final(loc).first()');
		expect(source).toContain('dx: 20mm');
		expect(source).toContain('dx: 115mm');
		expect(source).toContain('Gerd Kind');
		expect(source).toContain('Unterschrift 2');
	});

	it('marks every page but the last as not to be printed', () => {
		const source = guardianSheetToTypst(guardianSheetInput);
		expect(source).toContain(
			'header: locate(loc => if loc.page() < counter(page).final(loc).first()'
		);
		expect(source).toContain('Nur zum Lesen: nicht ausdrucken, nicht mitschicken.');
	});

	it('has one column for one guardian', () => {
		const source = guardianSheetToTypst({ ...guardianSheetInput, guardians: ['Gabi Kind'] });
		expect(source).not.toContain('dx: 115mm');
	});
});
