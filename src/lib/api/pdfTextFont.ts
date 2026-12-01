// fontkit's Indic, Khmer, Myanmar, … shapers are compiled generators that expect this global;
// without it laying out such a name throws. With its extension: the package has no exports map, and
// Node's own resolution (the e2e server's) finds no file without it
import 'regenerator-runtime/runtime.js';
import fontkit from '@pdf-lib/fontkit';
import bidiFactory from 'bidi-js';
import type { Color, PDFDocument, PDFFont, PDFPage } from 'pdf-lib';
import { fetchFallbackFont } from './fallbackFonts';

/**
 * Text in the PDFs the browser builds with pdf-lib: in the document's own font where it has the
 * letters, else in Go Noto (`fallbackFonts`), so a name in any script prints. pdf-lib draws a text
 * in one font and left to right: a text is cut into runs of one font and one direction, put in
 * visual order by the Unicode bidi algorithm, and each run shaped by fontkit (Arabic joining, Indic
 * conjuncts; it reverses right-to-left runs itself).
 */
export interface TextFont {
	/** The width of `text` drawn at `size`, in points. */
	width(args: { text: string; size: number }): number;
	/** Draws `text` with its left end at `x` and its baseline at `y`. */
	draw(args: {
		page: PDFPage;
		text: string;
		x: number;
		y: number;
		size: number;
		color: Color;
	}): void;
}

const bidi = bidiFactory();
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

const characterSets = new WeakMap<PDFFont, Set<number>>();

function characterSet(font: PDFFont): Set<number> {
	const known = characterSets.get(font);
	if (known) return known;
	const set = new Set(font.getCharacterSet());
	characterSets.set(font, set);
	return set;
}

/** Invisible formatting (joiners, direction marks): drawn by a font that has it, else left out. */
const isFormat = (char: string) => /\p{Cf}/u.test(char);

function hasGlyphs({ font, text }: { font: PDFFont; text: string }): boolean {
	const known = characterSet(font);
	return [...text].every((char) => known.has(char.codePointAt(0) ?? -1));
}

/** A letter, mark or number decides its font; spaces and punctuation stay in the one before. */
const isNeutral = (cluster: string) => !/[\p{L}\p{M}\p{N}]/u.test(cluster);

/**
 * The font one cluster (what reads as one character) is drawn in, and the text it is drawn as:
 * itself in the first font that has all of it, else without its diacritics, else "?".
 */
function placeCluster({
	fonts,
	cluster,
	previous
}: {
	fonts: readonly PDFFont[];
	cluster: string;
	previous: PDFFont | undefined;
}): { font: PDFFont; text: string } {
	// direction marks and the like on their own have done their work in the bidi levels
	if ([...cluster].every(isFormat)) return { font: fonts[0], text: '' };
	if (previous && isNeutral(cluster) && hasGlyphs({ font: previous, text: cluster })) {
		return { font: previous, text: cluster };
	}
	const font = fonts.find((candidate) => hasGlyphs({ font: candidate, text: cluster }));
	if (font) return { font, text: cluster };
	const visible = [...cluster].filter((char) => !isFormat(char)).join('');
	const plain = visible.normalize('NFD').replace(/\p{M}/gu, '');
	const plainFont = plain && fonts.find((candidate) => hasGlyphs({ font: candidate, text: plain }));
	if (plainFont) return { font: plainFont, text: plain };
	return { font: fonts[0], text: visible ? '?' : '' };
}

interface Run {
	text: string;
	font: PDFFont;
	/** The bidi embedding level: odd is right to left. */
	level: number;
}

const isStrongRtl = (char: string) => {
	const type = bidi.getBidiCharTypeName(char);
	return type === 'R' || type === 'AL';
};

/**
 * A right-to-left run as fontkit should get it: fontkit reverses a run of a right-to-left script
 * but mirrors nothing, so brackets are mirrored here; a run without such letters (punctuation
 * between two Arabic words in another font) fontkit keeps as it is, so it is reversed here too.
 */
function rightToLeft(text: string): string {
	const mirrored = [...text].map((char) => bidi.getMirroredCharacter(char) ?? char);
	if (mirrored.some(isStrongRtl)) return mirrored.join('');
	return [...graphemes.segment(mirrored.join(''))]
		.map(({ segment }) => segment)
		.reverse()
		.join('');
}

/** The runs of `text` in logical order. */
function logicalRuns({ fonts, text }: { fonts: readonly PDFFont[]; text: string }): Run[] {
	// one line: control characters (tabs, line breaks) are spaces
	const line = text.normalize('NFC').replace(/\p{Cc}/gu, ' ');
	const { levels } = bidi.getEmbeddingLevels(line, 'auto');
	const runs: Run[] = [];
	for (const { segment, index } of graphemes.segment(line)) {
		const last = runs.at(-1);
		const placed = placeCluster({ fonts, cluster: segment, previous: last?.font });
		if (!placed.text) continue;
		const level = levels[index] ?? 0;
		if (last && last.font === placed.font && last.level === level) last.text += placed.text;
		else runs.push({ ...placed, level });
	}
	return runs;
}

/** The runs from left to right (rule L2 of the bidi algorithm), right-to-left ones prepared. */
function visualRuns(runs: Run[]): Run[] {
	const order = [...runs];
	const levels = order.map(({ level }) => level);
	const lowestOdd = Math.min(...levels.filter((level) => level % 2 === 1));
	for (let level = Math.max(...levels); level >= lowestOdd; level--) {
		let start = 0;
		while (start < order.length) {
			if (order[start].level < level) {
				start++;
				continue;
			}
			let end = start;
			while (end < order.length && order[end].level >= level) end++;
			order.splice(start, end - start, ...order.slice(start, end).reverse());
			start = end;
		}
	}
	return order.map((run) => (run.level % 2 === 1 ? { ...run, text: rightToLeft(run.text) } : run));
}

/** Text in the first of `fonts` that has its letters; the first font draws what none has, as "?". */
function createTextFont(fonts: readonly [PDFFont, ...PDFFont[]]): TextFont {
	const runsOf = (text: string) => visualRuns(logicalRuns({ fonts, text }));
	const widthOf = ({ text, size }: { text: string; size: number }) =>
		runsOf(text).reduce((sum, run) => sum + run.font.widthOfTextAtSize(run.text, size), 0);
	return {
		width: widthOf,
		draw({ page, text, x, y, size, color }) {
			let left = x;
			for (const run of runsOf(text)) {
				page.drawText(run.text, { x: left, y, size, font: run.font, color });
				left += run.font.widthOfTextAtSize(run.text, size);
			}
		}
	};
}

/** The characters of `texts` none of `fonts` has, leaving out invisible ones and controls. */
function missingCharacters({ fonts, texts }: { fonts: PDFFont[]; texts: readonly string[] }) {
	return [...texts.join('').normalize('NFC')].filter(
		(char) =>
			!/[\p{Cc}\p{Cf}]/u.test(char) &&
			!fonts.some((font) => characterSet(font).has(char.codePointAt(0) ?? -1))
	);
}

/**
 * `primary` with what Go Noto adds for `texts`, all the text the font will draw: Kurrent of the
 * weight when `primary` lacks a letter, CJK Extra when Kurrent does too. A document in one script
 * fetches nothing. The fallbacks are subset, so the PDF holds only the glyphs it uses.
 */
export async function embedTextFont({
	pdf,
	primary,
	weight,
	texts
}: {
	pdf: PDFDocument;
	primary: PDFFont;
	weight: 'regular' | 'bold';
	texts: readonly string[];
}): Promise<TextFont> {
	const fonts: [PDFFont, ...PDFFont[]] = [primary];
	pdf.registerFontkit(fontkit);
	for (const fallback of [
		weight === 'bold' ? 'kurrentBold' : 'kurrentRegular',
		'cjkExtra'
	] as const) {
		if (missingCharacters({ fonts, texts }).length === 0) break;
		fonts.push(await pdf.embedFont(await fetchFallbackFont(fallback), { subset: true }));
	}
	return createTextFont(fonts);
}
