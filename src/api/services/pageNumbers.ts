import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import fontkit from '@pdf-lib/fontkit';
import { PDFArray, PDFDocument, PDFName, PDFRef, rgb, type PDFPage } from 'pdf-lib';
import { embedTextFont } from '#lib/api/pdfTextFont';
import { POINTS_PER_MM } from '#lib/helpers/documentLayout';
import { m } from '#lib/paraglide/messages';

/**
 * Page numbers of the document PDFs ("Seite 3 von 12"), drawn by pdf-lib rather than Typst so they
 * run on through PDFs merged from several (the one PDF of everything signed): centred at the foot
 * of every page, below any footer and clear of a guardian sheet's corner marks. Each number is a
 * content stream of its own, which the page names (`STAMP`): numbering again removes it first, so a
 * page carries one number, counted through the whole file, and no hidden earlier one.
 */

/** The number's baseline above the page's bottom edge, in millimetres, and its size in points. */
const BASELINE = 8;
const SIZE = 8.5;
/** The page's entry naming the content stream its number is drawn in. */
const STAMP = PDFName.of('DelegatorPageNumber');

/** Takes the number an earlier numbering drew off `page`. */
function removeStamp(page: PDFPage) {
	const earlier = page.node.get(STAMP);
	const contents = page.node.Contents();
	if (!(earlier instanceof PDFRef) || !(contents instanceof PDFArray)) return;
	const at = contents.indexOf(earlier);
	if (at !== undefined) contents.remove(at);
}

/** Names the content stream just drawn into, the page's last, as its number's. */
function markStamp(page: PDFPage) {
	const contents = page.node.Contents();
	const last = contents instanceof PDFArray ? contents.get(contents.size() - 1) : undefined;
	if (last instanceof PDFRef) page.node.set(STAMP, last);
}

/** Outfit, as the Typst PDFs set their text (`typst-assets/fonts`). */
async function outfit(pdf: PDFDocument, texts: readonly string[]) {
	const bytes = await readFile(join(process.cwd(), 'typst-assets', 'fonts', 'Outfit-Regular.ttf'));
	pdf.registerFontkit(fontkit);
	const primary = await pdf.embedFont(bytes, { subset: true });
	return embedTextFont({ pdf, primary, weight: 'regular', texts });
}

/**
 * Numbers every page of `pdf`, loaded for this alone (its drawing goes into a stream of its own),
 * `label` saying page and total.
 */
async function numberPages({
	pdf,
	label
}: {
	pdf: PDFDocument;
	label: (position: { page: number; total: number }) => string;
}) {
	const pages = pdf.getPages();
	const total = pages.length;
	const texts = pages.map((_, index) => label({ page: index + 1, total }));
	const font = await outfit(pdf, texts);
	pages.forEach((page, index) => {
		const { width } = page.getSize();
		const text = texts[index];
		removeStamp(page);
		font.draw({
			page,
			text,
			x: width / 2 - font.width({ text, size: SIZE }) / 2,
			y: BASELINE * POINTS_PER_MM,
			size: SIZE,
			color: rgb(0.29, 0.29, 0.29)
		});
		markStamp(page);
	});
}

/** `bytes` with every page numbered ("Seite 3 von 12"), counted through the whole file. */
export async function withPageNumbers(bytes: Uint8Array) {
	const pdf = await PDFDocument.load(bytes);
	await numberPages({ pdf, label: (position) => m.documentPdfPage(position) });
	return pdf.save();
}
