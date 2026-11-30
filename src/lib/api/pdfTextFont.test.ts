// @vitest-environment node
import { readFile } from 'node:fs/promises';
import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { pdfText, renderPdfPage } from '#lib/paperScan/scanSimulation';
import { fallbackFontFile, fetchedFallbackFonts as fetchedFonts } from './fallbackFontsOnDisk';
import { NAMES_IN_EVERY_SCRIPT } from './namesInEveryScript';
import { embedTextFont } from './pdfTextFont';

// Go Noto is 15 MB to parse and pages are rendered: seconds per test under coverage in CI
vi.setConfig({ testTimeout: 60_000 });

vi.mock('./fallbackFonts', async () => ({
	fetchFallbackFont: (await import('./fallbackFontsOnDisk')).readFallbackFont
}));

beforeEach(() => {
	fetchedFonts.length = 0;
});

const outfit = (weight: 'Regular' | 'Bold') => readFile(`typst-assets/fonts/Outfit-${weight}.ttf`);

/** A document with Outfit embedded, as the nametags have it, and a page to draw on. */
async function document(weight: 'Regular' | 'Bold' = 'Regular') {
	const pdf = await PDFDocument.create();
	pdf.registerFontkit(fontkit);
	const primary = await pdf.embedFont(await outfit(weight), { subset: true });
	return { pdf, primary, page: pdf.addPage([800, 2000]) };
}

/** What `draw` hands pdf-lib, run by run from left to right. */
function drawnRuns(page: PDFPage) {
	const spy = vi.spyOn(page, 'drawText');
	return () =>
		spy.mock.calls.map(([text, options]) => ({ text, font: options?.font, x: options?.x ?? 0 }));
}

/** The glyph ids fontkit picks for `text` in the font's file: 0 is the empty box. */
async function glyphIds({ text, file }: { text: string; file: string }) {
	const font = fontkit.create(await readFile(file));
	return font.layout(text).glyphs.map(({ id }) => id);
}

const fileOf = ({ font, primary }: { font: PDFFont | undefined; primary: PDFFont }) => {
	if (font === primary) return 'typst-assets/fonts/Outfit-Regular.ttf';
	return fallbackFontFile(font?.name.includes('CJK') ? 'cjkExtra' : 'kurrentRegular');
};

describe('embedTextFont', () => {
	test('fetches nothing for text its own font has', async () => {
		const { pdf, primary } = await document();
		await embedTextFont({
			pdf,
			primary,
			weight: 'regular',
			texts: ['Łukasz Ștefănescu', 'Zoë Müller-Lüdenscheidt', 'José']
		});
		expect(fetchedFonts).toEqual([]);
	});

	test('fetches Kurrent of the weight for other scripts, CJK Extra only for rarer ideographs', async () => {
		const { pdf, primary } = await document('Bold');
		await embedTextFont({ pdf, primary, weight: 'bold', texts: ['Анна', '李小龙'] });
		expect(fetchedFonts).toEqual(['kurrentBold']);
		fetchedFonts.length = 0;
		await embedTextFont({ pdf, primary, weight: 'regular', texts: ['山﨑'] });
		expect(fetchedFonts).toEqual(['kurrentRegular', 'cjkExtra']);
	});
});

describe('a text font', () => {
	test('draws a name of every script with a glyph for every letter', async () => {
		const { pdf, primary, page } = await document();
		const names = Object.values(NAMES_IN_EVERY_SCRIPT);
		const font = await embedTextFont({ pdf, primary, weight: 'regular', texts: names });
		const runs = drawnRuns(page);
		names.forEach((text, index) =>
			font.draw({ page, text, x: 20, y: 1980 - index * 40, size: 20, color: rgb(0, 0, 0) })
		);
		for (const { text, font: drawnWith } of runs()) {
			expect(text).not.toContain('?');
			const ids = await glyphIds({ text, file: fileOf({ font: drawnWith, primary }) });
			expect(ids, text).not.toContain(0);
		}
		// the fallbacks are subset to what is drawn, and the subsets still hold the outlines: each
		// line has ink for every character (a broken subset leaves most of them blank)
		const bytes = await pdf.save();
		expect(bytes.length).toBeLessThan(1_500_000);
		const picture = await renderPdfPage({ bytes, dpi: 72 });
		names.forEach((text, index) => {
			const baseline = 2000 - (1980 - index * 40);
			let ink = 0;
			for (let y = baseline - 22; y < baseline + 8; y++) {
				for (let x = 20; x < picture.width; x++) {
					if (picture.data[(y * picture.width + x) * 4] < 128) ink++;
				}
			}
			const characters = [...new Intl.Segmenter().segment(text.replaceAll(' ', ''))].length;
			expect(ink / characters, text).toBeGreaterThan(12);
		});
	});

	test('keeps letter-only scripts readable as text', async () => {
		const { pdf, primary, page } = await document();
		const names = ['Łukasz', 'Αλέξανδρος', 'Анна Петрова', '李小龙', '山﨑', '김민준', 'Արամ'];
		const font = await embedTextFont({ pdf, primary, weight: 'regular', texts: names });
		names.forEach((text, index) =>
			font.draw({ page, text, x: 20, y: 1980 - index * 40, size: 20, color: rgb(0, 0, 0) })
		);
		// pdf.js splits a text where the font changes: compared without spaces
		const { texts } = await pdfText({ bytes: await pdf.save() });
		const read = texts.map(({ text }) => text.replaceAll(' ', '')).join('');
		for (const name of names) expect(read).toContain(name.replaceAll(' ', ''));
	});

	test('puts right-to-left words right to left, the rest in reading order', async () => {
		const { pdf, primary, page } = await document();
		const text = 'Mohammed محمد علي Ali';
		const font = await embedTextFont({ pdf, primary, weight: 'regular', texts: [text] });
		const runs = drawnRuns(page);
		font.draw({ page, text, x: 0, y: 0, size: 10, color: rgb(0, 0, 0) });
		// fontkit reverses the Arabic run itself: it gets it in reading order; the space after it
		// is left to right again, a run of its own
		expect(runs().map(({ text }) => text)).toEqual(['Mohammed ', 'محمد علي', ' ', 'Ali']);
		const xs = runs().map(({ x }) => x);
		expect(xs).toEqual([...xs].sort((a, b) => a - b));
	});

	test('orders the words of a right-to-left name in another font from the right', async () => {
		const { pdf, primary, page } = await document();
		// the hyphen and the space stay in Kurrent with the letters, the number is Outfit's
		const text = 'דוד-כהן 2';
		const font = await embedTextFont({ pdf, primary, weight: 'regular', texts: [text] });
		const runs = drawnRuns(page);
		font.draw({ page, text, x: 0, y: 0, size: 10, color: rgb(0, 0, 0) });
		expect(runs().map(({ text, font }) => [text, font === primary])).toEqual([
			['2', true],
			['דוד-כהן ', false]
		]);
	});

	test('mirrors brackets in right-to-left text', async () => {
		const { pdf, primary, page } = await document();
		const text = 'מרים (דוד)';
		const font = await embedTextFont({ pdf, primary, weight: 'regular', texts: [text] });
		const runs = drawnRuns(page);
		font.draw({ page, text, x: 0, y: 0, size: 10, color: rgb(0, 0, 0) });
		const [run] = runs();
		// fontkit reverses the run, so what reads first ends up rightmost; the brackets are swapped
		// so that, reversed, the bracket opening the name is still drawn opening towards it
		expect(run.text).toBe('מרים )דוד(');
		const glyphs = (await glyphIds({ text: run.text, file: fileOf({ font: run.font, primary }) }))
			.length;
		expect(glyphs).toBe(run.text.length);
	});

	test('measures what it draws', async () => {
		const { pdf, primary, page } = await document();
		const text = 'Anna Анна 李 محمد';
		const font = await embedTextFont({ pdf, primary, weight: 'regular', texts: [text] });
		const runs = drawnRuns(page);
		font.draw({ page, text, x: 0, y: 0, size: 10, color: rgb(0, 0, 0) });
		const drawn = runs();
		const last = drawn.at(-1);
		const end = (last?.x ?? 0) + (last?.font?.widthOfTextAtSize(last.text, 10) ?? 0);
		expect(font.width({ text, size: 10 })).toBeCloseTo(end);
		expect(font.width({ text: '', size: 10 })).toBe(0);
	});

	test('draws what no font has as "?", leaves out invisible marks, composes accents', async () => {
		const { pdf, primary, page } = await document();
		const texts = ['A\u{10FFFD}B', 'José‎', 'Tab\there'];
		const font = await embedTextFont({ pdf, primary, weight: 'regular', texts });
		const runs = drawnRuns(page);
		for (const text of texts) font.draw({ page, text, x: 0, y: 0, size: 10, color: rgb(0, 0, 0) });
		expect(runs().map(({ text }) => text)).toEqual(['A?B', 'José', 'Tab here']);
	});
});
