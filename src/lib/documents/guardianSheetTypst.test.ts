import { describe, expect, it } from 'vitest';
import { guardianSheetToTypst, type GuardianSheetInput } from './guardianSheetTypst';

const input: GuardianSheetInput = {
	brand: 'dmun',
	lang: 'de',
	conference: 'MUN-SH 2027',
	labels: {
		title: 'Einverständnis der Erziehungsberechtigten',
		intro: 'Bitte unterschreibt.',
		child: 'Kind',
		birthday: 'Geburtsdatum',
		address: 'Adresse',
		version: 'Fassung',
		signedAt: 'unterschrieben am',
		consent: 'Wir stimmen zu.',
		placeDate: 'Ort, Datum',
		signature: (number) => `Unterschrift ${number}`,
		guardian: (number) => `Erziehungsberechtigte*r ${number}`
	},
	child: { name: 'Kim Kind', birthday: '01.02.2011', address: 'Teststraße 1, 24103 Kiel' },
	documents: [
		{
			title: 'Einwilligung Bildnutzung',
			number: 2,
			hash: 'abcdef0123456789',
			signedAt: '03.12.2026',
			summary: ['Fotos: ja', 'Videos: nein'],
			guardianText: 'Wir willigen ein #ernsthaft.'
		}
	],
	guardians: ['Gabi Kind', 'Gerd Kind']
};

describe('guardianSheetToTypst', () => {
	it('lists the documents with version, answers and the guardians’ text, escaped', () => {
		const source = guardianSheetToTypst(input);
		expect(source).toContain('Einwilligung Bildnutzung');
		expect(source).toContain('Fassung 2 · abcdef01');
		expect(source).toContain('- Fotos: ja');
		expect(source).toContain('Wir willigen ein \\#ernsthaft.');
	});

	it('puts each guardian’s name above their column on the last page', () => {
		const source = guardianSheetToTypst(input);
		expect(source).toContain('counter(page).final(loc).first()');
		expect(source).toContain('dx: 20mm');
		expect(source).toContain('dx: 115mm');
		expect(source).toContain('Gerd Kind');
		expect(source).toContain('Unterschrift 2');
	});

	it('has one column for one guardian', () => {
		const source = guardianSheetToTypst({ ...input, guardians: ['Gabi Kind'] });
		expect(source).not.toContain('dx: 115mm');
	});
});
