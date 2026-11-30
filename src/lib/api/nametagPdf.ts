import fontkit from '@pdf-lib/fontkit';
import { PDFDocument } from 'pdf-lib';
import { embedTextFont, type TextFont } from './pdfTextFont';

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
