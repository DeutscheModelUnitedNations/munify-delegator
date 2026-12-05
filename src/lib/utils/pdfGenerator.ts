import { m } from '#lib/paraglide/messages';
import { PDFDocument, rgb, PDFPage, PDFName, PDFString } from 'pdf-lib';
import { toast } from 'svelte-sonner';
import fontkit from '@pdf-lib/fontkit';
import { downloadPDF } from '#lib/utils/downloadHelpers';
import { layoutCertificateSessions } from '#lib/utils/certificateSessionLayout';
import { signedCodeLink } from '#lib/signedCode/signedCode';
import {
	boxInPoints,
	defaultLayout,
	DOCUMENT_ELEMENTS,
	isHidden,
	POINTS_PER_MM,
	squareInPoints,
	textInPoints,
	type DocumentLayout,
	type SquarePlacement,
	type TextPlacement
} from '#lib/helpers/documentLayout';
import { fitQrSquare, minQrSide, qrMatrix } from '#lib/helpers/qrSize';
import { drawQr } from '#lib/api/pdfQr';
import { embedTextFont, type TextFont } from '#lib/api/pdfTextFont';
import { logger } from '#lib/logger';

/**
 * The certificate of participation, drawn onto the conference's own template where the layout
 * places its parts (`#lib/helpers/documentLayout`): the holder's name, the sessions they were at and
 * the signed code of the certificate as a QR code.
 */

export interface ParticipantCertificateData {
	fullName?: string | null;
	/** The signed certificate (`getCertificate`), drawn as a QR code of its link. */
	code?: string | null;
	/** The names of the check-in sessions the holder was checked in at. */
	sessions?: readonly string[];
}

/** Writes the holder's name, centred where the layout places it, if it does. */
function drawCertificateName({
	page,
	font,
	name,
	placement
}: {
	page: PDFPage;
	font: TextFont;
	name: string;
	placement: TextPlacement;
}) {
	if (isHidden(placement)) return;
	const at = textInPoints({ placement, ...page.getSize() });
	font.draw({
		page,
		text: name,
		x: at.x - font.width({ text: name, size: at.size }) / 2,
		y: at.baseline,
		size: at.size,
		color: rgb(0, 0, 0)
	});
}

/**
 * Draws the check-in sessions the holder was at in the box the layout gives them: a heading, then
 * each session with a checkmark drawn as two lines (no font glyph needed). Sessions they missed are
 * not on the list.
 */
function drawCertificateSessions({
	page,
	font,
	sessions,
	hidden,
	area
}: {
	page: PDFPage;
	font: TextFont;
	sessions: readonly string[];
	hidden: boolean;
	area: { left: number; top: number; bottom: number };
}) {
	if (hidden) return;
	const heading = m.certificateSessionsHeading();
	const layout = layoutCertificateSessions({
		sessions,
		options: {
			left: area.left,
			top: area.top - 9,
			bottom: area.bottom,
			measure: (text, size) => font.width({ text, size })
		}
	});
	if (!layout) return;

	const black = rgb(0, 0, 0);
	font.draw({ page, text: heading, ...layout.heading, color: black });
	for (const row of layout.rows) {
		const { box } = layout;
		const boxY = row.y - box * 0.1;
		const thickness = Math.max(0.9, box / 7);
		page.drawLine({
			start: { x: row.x + box * 0.08, y: boxY + box * 0.5 },
			end: { x: row.x + box * 0.36, y: boxY + box * 0.15 },
			thickness,
			color: black
		});
		page.drawLine({
			start: { x: row.x + box * 0.36, y: boxY + box * 0.15 },
			end: { x: row.x + box * 0.92, y: boxY + box * 0.9 },
			thickness,
			color: black
		});
		font.draw({
			page,
			text: row.name,
			x: row.x + box + 5,
			y: row.y,
			size: layout.size,
			color: black
		});
	}
}

/**
 * Space Mono, as the app serves it: the forms' typeface. What people typed is drawn in it with Go
 * Noto behind it (`#lib/api/pdfTextFont`), never in a standard font (WinAnsi only, throws on Ł).
 */
async function embedSpaceMono({
	pdfDoc,
	weight
}: {
	pdfDoc: PDFDocument;
	weight: 'Regular' | 'Bold';
}) {
	pdfDoc.registerFontkit(fontkit);
	const bytes = await fetch(`/fonts/SpaceMono-${weight}.ttf`).then((res) => res.arrayBuffer());
	return pdfDoc.embedFont(bytes);
}

/** The text font of the certificate: Space Mono with Go Noto behind it, for any script. */
async function embedCertificateFont({
	pdfDoc,
	texts
}: {
	pdfDoc: PDFDocument;
	texts: readonly string[];
}): Promise<TextFont> {
	const primary = await embedSpaceMono({ pdfDoc, weight: 'Regular' });
	return embedTextFont({ pdf: pdfDoc, primary, weight: 'regular', texts });
}

/**
 * The link a signed code stands for: what its QR code holds, so the team's phones open the person's
 * page with the camera app, and what the scanners check.
 */
const codeLink = (code: string) => signedCodeLink({ origin: window.location.origin, code });

/**
 * Draws a QR code of `text` where `placement` puts it on `page`, as vectors so it prints sharp.
 * It is never smaller than `minSide` (millimetres) nor than its modules need to stay readable
 * (`minQrSide`): a code that would be smaller grows around its centre, staying on the page.
 * Answers where it ended up, in points.
 */
async function placeQrCode({
	pdfDoc,
	page,
	text,
	placement,
	minSide,
	corporate
}: {
	pdfDoc: PDFDocument;
	page: PDFPage;
	text: string;
	placement: SquarePlacement;
	minSide: number;
	corporate: boolean;
}) {
	const { width, height } = page.getSize();
	const modules = qrMatrix({ text, withEmblem: false }).size;
	const square = fitQrSquare({
		square: squareInPoints({ placement, width, height }),
		minSide: Math.max(minSide * POINTS_PER_MM, minQrSide({ modules, corporate })),
		page: { width, height }
	});
	await drawQr({
		pdf: pdfDoc,
		page,
		text,
		box: { x: square.left, top: square.bottom + square.side, side: square.side },
		corporate
	});
	return square;
}

/** Draws the certificate onto the first page of `pdfDoc`, its template. */
async function drawCertificate({
	pdfDoc,
	data,
	layout,
	corporate
}: {
	pdfDoc: PDFDocument;
	data: ParticipantCertificateData;
	layout: DocumentLayout<'certificate'>;
	corporate: boolean;
}) {
	if (!data.fullName) throw new Error('Full name is required for the certificate');
	if (!data.code) throw new Error('The signed code is required for the certificate');
	const page = pdfDoc.getPage(0);
	const font = await embedCertificateFont({
		pdfDoc,
		texts: [
			data.fullName,
			...(data.sessions ?? []),
			m.certificateVerify(),
			m.certificateSessionsHeading()
		]
	});
	const { width, height } = page.getSize();
	const black = rgb(0, 0, 0);

	drawCertificateName({ page, font, name: data.fullName, placement: layout.name });

	const verifyUrl = codeLink(data.code);
	const { left, bottom, side } = await placeQrCode({
		pdfDoc,
		page,
		text: verifyUrl,
		placement: layout.qr,
		minSide: DOCUMENT_ELEMENTS.certificate.qr.minSide,
		corporate
	});

	// The caption above the code links where the code does, for those reading on screen.
	const verifyText = m.certificateVerify();
	const captionSize = 8;
	const captionWidth = font.width({ text: verifyText, size: captionSize });
	const captionX = left + (side - captionWidth) / 2;
	const captionY = bottom + side + 4;
	font.draw({
		page,
		text: verifyText,
		x: captionX,
		y: captionY,
		size: captionSize,
		color: black
	});
	const link = pdfDoc.context.register(
		pdfDoc.context.obj({
			Type: 'Annot',
			Subtype: 'Link',
			Rect: [
				Math.min(left, captionX),
				bottom,
				Math.max(left + side, captionX + captionWidth),
				captionY + captionSize
			],
			Border: [0, 0, 0],
			A: pdfDoc.context.obj({ Type: 'Action', S: 'URI', URI: PDFString.of(verifyUrl) })
		})
	);
	page.node.set(PDFName.of('Annots'), pdfDoc.context.obj([link]));

	drawCertificateSessions({
		page,
		font,
		sessions: data.sessions ?? [],
		hidden: isHidden(layout.sessions),
		area: boxInPoints({ placement: layout.sessions, width, height })
	});
}

/**
 * Loads a template from where the API serves it. A data URL still works, which is what the
 * built-in test print templates are.
 */
async function loadTemplate(source: string): Promise<PDFDocument> {
	if (source.startsWith('data:')) return PDFDocument.load(source);
	const response = await fetch(source);
	if (!response.ok) throw new Error(`Could not load the template (${response.status})`);
	return PDFDocument.load(await response.arrayBuffer());
}

async function generateCertificatePDF({
	data,
	certificate,
	layout,
	corporate
}: {
	data: ParticipantCertificateData;
	certificate: string;
	layout: DocumentLayout<'certificate'>;
	corporate: boolean;
}) {
	const pdfDoc = await loadTemplate(certificate);
	await drawCertificate({ pdfDoc, data, layout, corporate });
	return pdfDoc.save();
}

export async function downloadCompleteCertificate({
	data,
	certificate,
	fileName,
	layout = defaultLayout('certificate'),
	corporate
}: {
	data: ParticipantCertificateData;
	certificate: string | undefined;
	fileName: string;
	/** Where the conference placed the name, sessions and QR code; the default otherwise. */
	layout?: DocumentLayout<'certificate'>;
	/** Whether the code is in the corporate design (`conference.qrCorporateDesign`). */
	corporate: boolean;
}): Promise<void> {
	try {
		if (!certificate) {
			toast.error(m.pdfMissingCertificate());
			throw new Error('Missing required PDF content');
		}
		const pdfBytes = await generateCertificatePDF({ data, certificate, layout, corporate });

		downloadPDF({ bytes: pdfBytes, filename: fileName });
	} catch (error) {
		logger.error('Error generating the certificate', error);
		throw error;
	}
}
