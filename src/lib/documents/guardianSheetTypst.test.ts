import { describe, expect, it } from 'vitest';
import { guardianSheetToTypst, SIGNATURE_LABEL } from './guardianSheetTypst';
import { guardianSheetInput } from './testContent';

const [media] = guardianSheetInput.documents;
const twoDocuments = {
	...guardianSheetInput,
	documents: [media, { ...media, documentId: 'document-contract', title: 'Vertrag' }],
	references: []
};

describe('guardianSheetToTypst', () => {
	it('sets each document in full under its version, with the guardians’ text, escaped', () => {
		const source = guardianSheetToTypst(guardianSheetInput);
		expect(source).toContain('Fassung 2 · abcdef01');
		expect(source).toContain('#heading(level: 2)[Einwilligung Bildnutzung #h(1fr) #box(');
		expect(source).toContain('Hiermit willige ich ein');
		expect(source).toContain('Wir willigen ein \\#ernsthaft.');
	});

	it('ends every document in its own unbreakable signature block that reports where it is', () => {
		const source = guardianSheetToTypst(twoDocuments);
		expect(source.match(/#metadata\(\(document: /g)).toHaveLength(2);
		expect(source).toContain(
			`(document: 0, page: loc.page(), y: loc.position().y / 1mm)) ${SIGNATURE_LABEL}`
		);
		expect(source).toContain(
			`(document: 1, page: loc.page(), y: loc.position().y / 1mm)) ${SIGNATURE_LABEL}`
		);
		// the second document starts on a page of its own
		expect(source.indexOf('#pagebreak()')).toBeLessThan(source.indexOf('[Vertrag #h(1fr)'));
		expect(source.match(/#pagebreak\(\)/g)).toHaveLength(1);
	});

	it('names the document signed, then each guardian above their column', () => {
		const source = guardianSheetToTypst(guardianSheetInput);
		expect(source).toContain('dx: 0mm');
		expect(source).toContain('dx: 80mm');
		expect(source).toContain('Gerd Kind');
		expect(source).toContain('Unterschrift der Erziehungsberechtigten zu');
		expect(source).toContain('Von Kim Kind unterschrieben am 03\\.12\\.2026');
	});

	it('marks the pages without signature lines as not to be printed', () => {
		const source = guardianSheetToTypst(guardianSheetInput);
		expect(source).toContain(`query(${SIGNATURE_LABEL}, loc).any(`);
		expect(source).toContain('Nur zum Lesen: nicht ausdrucken, nicht mitschicken.');
		expect(source).toContain('Unterschreiben und zurückschicken · Kim Kind');
	});

	it('appends the documents referred to, after a page break, without lines', () => {
		const source = guardianSheetToTypst(guardianSheetInput);
		const references = source.indexOf('#heading(level: 1)[Verwiesene Dokumente]');
		expect(references).toBeGreaterThan(source.lastIndexOf('#block(breakable: false'));
		expect(source.slice(references)).toContain('[Vertragsbedingungen #h(1fr)');
		expect(source.slice(references)).toContain('Fassung 3 · 01234567');
		expect(source.slice(references)).not.toContain(SIGNATURE_LABEL);
		expect(guardianSheetToTypst({ ...guardianSheetInput, references: [] })).not.toContain(
			'Verwiesene Dokumente'
		);
	});

	it('has one column for one guardian', () => {
		const source = guardianSheetToTypst({ ...guardianSheetInput, guardians: ['Gabi Kind'] });
		expect(source).not.toContain('dx: 80mm');
	});
});
