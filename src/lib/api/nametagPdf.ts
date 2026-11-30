import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb } from 'pdf-lib';
import { embedTextFont, type TextFont } from './pdfTextFont';

// the corporate colours (the dmun daisyUI theme)
export const PRIMARY = rgb(1 / 255, 84 / 255, 143 / 255);
export const NEUTRAL = rgb(27 / 255, 24 / 255, 55 / 255);
export const MUTED = rgb(109 / 255, 147 / 255, 146 / 255);
export const WHITE = rgb(1, 1, 1);

/** A rectangle with rounded corners, which pdf-lib can only draw as a path. */
export function roundedRectPath({
	width,
	height,
	radius
}: {
	width: number;
	height: number;
	radius: number;
}) {
	return [
		`M ${radius} 0`,
		`L ${width - radius} 0`,
		`Q ${width} 0 ${width} ${radius}`,
		`L ${width} ${height - radius}`,
		`Q ${width} ${height} ${width - radius} ${height}`,
		`L ${radius} ${height}`,
		`Q 0 ${height} 0 ${height - radius}`,
		`L 0 ${radius}`,
		`Q 0 0 ${radius} 0`,
		'Z'
	].join(' ');
}

/** Outfit, the corporate typeface, regular and bold: the whole of it (`typst-assets/fonts/`). */
export interface NametagFonts {
	regular: ArrayBuffer;
	bold: ArrayBuffer;
}

/**
 * A new document with both weights of the typeface embedded, each with Go Noto behind it for the
 * letters Outfit lacks (`#lib/api/pdfTextFont`). `texts` is everything the document will print.
 */
export async function createNametagPdf({
	fonts,
	texts
}: {
	fonts: NametagFonts;
	texts: readonly string[];
}): Promise<{ pdf: PDFDocument; regular: TextFont; bold: TextFont }> {
	const pdf = await PDFDocument.create();
	pdf.registerFontkit(fontkit);
	const [regular, bold] = await Promise.all(
		(['regular', 'bold'] as const).map(async (weight) =>
			embedTextFont({
				pdf,
				primary: await pdf.embedFont(fonts[weight], { subset: true }),
				weight,
				texts
			})
		)
	);
	return { pdf, regular, bold };
}
