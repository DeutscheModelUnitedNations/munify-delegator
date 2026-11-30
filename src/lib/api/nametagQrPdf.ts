import type { PDFDocument, PDFPage } from 'pdf-lib';
import { createNametagPdf, type NametagFonts } from './nametagPdf';
import { MUTED, NEUTRAL, PRIMARY } from './pdfStyle';
import type { TextFont } from './pdfTextFont';
import { drawQr } from './pdfQr';

export interface NametagQrPdfOptions {
	/** Where the QR code leads: the page that tells a participant where to go. */
	url: string;
	/** "Bitte scannen und bereithalten!" in the reader's language. */
	prompt: string;
	conferenceTitle: string;
	/** The conference's logo as PNG, in the header. */
	logo: Uint8Array | null;
	/** The conference's emblem as PNG, in the middle of the QR code. */
	emblem: Uint8Array | null;
	/** The conference's `qrCorporateDesign`: the corporate look, or a plain code. */
	corporate: boolean;
	fonts: NametagFonts;
}

// A4, portrait: the sheet hangs at the entrance and is scanned from a short distance
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 44;

/** The logo centred at the top; returns how far down the next element starts. */
async function drawLogo({
	pdf,
	page,
	logoBytes,
	top
}: {
	pdf: PDFDocument;
	page: PDFPage;
	logoBytes: Uint8Array;
	top: number;
}) {
	const logo = await pdf.embedPng(logoBytes);
	const height = 64;
	const width = Math.min((logo.width / logo.height) * height, 260);
	page.drawImage(logo, {
		x: (PAGE_WIDTH - width) / 2,
		y: top - (width / logo.width) * logo.height,
		width,
		height: (width / logo.width) * logo.height
	});
	return height + 40;
}

/** Breaks the prompt into as few lines as fit the width. */
function wrapLines({
	prompt,
	bold,
	size,
	width
}: {
	prompt: string;
	bold: TextFont;
	size: number;
	width: number;
}): string[] {
	const lines: string[] = [];
	for (const word of prompt.split(' ')) {
		const current = lines.at(-1);
		if (current && bold.width({ text: `${current} ${word}`, size }) <= width) {
			lines[lines.length - 1] = `${current} ${word}`;
		} else {
			lines.push(word);
		}
	}
	return lines;
}

/** A single sheet: the logo, the call to scan, and the QR code. */
export async function buildNametagQrPdf({
	url,
	prompt,
	conferenceTitle,
	logo: logoBytes,
	emblem,
	corporate,
	fonts
}: NametagQrPdfOptions): Promise<Uint8Array> {
	const { pdf, regular, bold } = await createNametagPdf({
		fonts,
		texts: [prompt, conferenceTitle]
	});
	const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
	const contentWidth = PAGE_WIDTH - MARGIN * 2;

	let y = PAGE_HEIGHT - MARGIN;
	if (logoBytes) y -= await drawLogo({ pdf, page, logoBytes, top: y });

	// as large as the width allows, over as many lines as needed
	const size = 44;
	const lines = wrapLines({ prompt, bold, size, width: contentWidth });
	for (const line of lines) {
		y -= size;
		bold.draw({
			page,
			text: line,
			x: (PAGE_WIDTH - bold.width({ text: line, size })) / 2,
			y,
			size,
			color: NEUTRAL
		});
		y -= 8;
	}
	page.drawRectangle({ x: (PAGE_WIDTH - 96) / 2, y: y - 18, width: 96, height: 6, color: PRIMARY });

	const side = Math.min(contentWidth, y - 18 - 60 - MARGIN - 20);
	await drawQr({
		pdf,
		page,
		text: url,
		box: { x: (PAGE_WIDTH - side) / 2, top: y - 50, side },
		corporate,
		emblemBytes: emblem
	});

	regular.draw({
		page,
		text: conferenceTitle,
		x: (PAGE_WIDTH - regular.width({ text: conferenceTitle, size: 12 })) / 2,
		y: MARGIN,
		size: 12,
		color: MUTED
	});

	return pdf.save();
}
