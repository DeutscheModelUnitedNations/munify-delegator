import { describe, expect, test } from 'vitest';
import {
	brandOfSeries,
	escapeTypstString,
	escapeTypstText,
	typstFactBox,
	typstLang,
	typstLogoImage,
	typstPreamble
} from './typstTemplate';

describe('brandOfSeries', () => {
	test('recognises the conference series however they are written', () => {
		expect(brandOfSeries('MUN-SH')).toBe('mun-sh');
		expect(brandOfSeries('mun sh')).toBe('mun-sh');
		expect(brandOfSeries('MUNBW')).toBe('munbw');
		expect(brandOfSeries('MUN-BW')).toBe('munbw');
	});

	test('prints anything else as DMUN', () => {
		expect(brandOfSeries('MUNOL')).toBe('dmun');
		expect(brandOfSeries(null)).toBe('dmun');
		expect(brandOfSeries(undefined)).toBe('dmun');
	});
});

describe('typstLang', () => {
	test('turns known ISO 639-3 codes into their two-letter form', () => {
		expect(typstLang('deu')).toBe('de');
		expect(typstLang('eng')).toBe('en');
	});

	test('keeps other codes and falls back to German', () => {
		expect(typstLang('swa')).toBe('swa');
		expect(typstLang('Deutsch')).toBe('de');
		expect(typstLang(null)).toBe('de');
	});
});

describe('escaping', () => {
	test('escapes every character that starts markup', () => {
		expect(escapeTypstText('#$*_`<>@~[]=/+-\\')).toBe(
			'\\#\\$\\*\\_\\`\\<\\>\\@\\~\\[\\]\\=\\/\\+\\-\\\\'
		);
		expect(escapeTypstText('Kenia „Nairobi“')).toBe('Kenia „Nairobi“');
	});

	test('keeps a number with a period from starting a numbered list', () => {
		expect(escapeTypstText('1. Ausschuss')).toBe('1\\. Ausschuss');
		expect(escapeTypstText('Artikel 2.4, Satz 3. Ende.')).toBe('Artikel 2\\.4, Satz 3\\. Ende.');
	});

	test('escapes quotes and backslashes in strings', () => {
		expect(escapeTypstString('a"b\\c')).toBe('a\\"b\\\\c');
	});
});

test('typstPreamble sets the brand accent and language', () => {
	const source = typstPreamble({ brand: 'munbw', lang: 'en' });
	expect(source).toContain('#let dmun-accent = rgb("#DC770A")');
	expect(source).toContain('font: ("Outfit", "Go Noto Kurrent", "Go Noto CJK Extra")');
	expect(source).toContain('lang: "en"');
});

describe('typstFactBox', () => {
	test('is empty without facts', () => {
		expect(typstFactBox([])).toBe('');
	});

	test('escapes labels and values', () => {
		expect(typstFactBox([{ label: 'Thema', value: '#1' }])).toContain(
			'[Thema] #linebreak() #text(size: 9.5pt)[\\#1]'
		);
	});

	test('puts a wide fact below both columns', () => {
		const box = typstFactBox([
			{ label: 'Fassung', value: '2' },
			{ label: 'Prüfsumme', value: 'abc', wide: true }
		]);
		// after the grid, so it gets the whole width
		expect(box.indexOf('[Prüfsumme]')).toBeGreaterThan(box.lastIndexOf('[Fassung]'));
		expect(box.slice(0, box.indexOf('#v(8pt)'))).not.toContain('Prüfsumme');
	});
});

describe('typstLogoImage', () => {
	const logo = { path: 'a.svg', darkPath: 'a-dark.svg', clearSpace: true };

	test('sets a file with its clear space larger', () => {
		expect(typstLogoImage({ logo })).toBe('image("a.svg", height: 2.1cm)');
		expect(typstLogoImage({ logo: { path: 'b.png', clearSpace: false } })).toBe(
			'image("b.png", height: 1.3cm)'
		);
	});

	test('takes the white version on dark, when there is one', () => {
		expect(typstLogoImage({ logo, dark: true })).toBe('image("a-dark.svg", height: 2.1cm)');
		expect(typstLogoImage({ logo: { path: 'b.png', clearSpace: false }, dark: true })).toBe(
			'image("b.png", height: 1.3cm)'
		);
	});
});
