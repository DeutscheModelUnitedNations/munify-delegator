import { m } from '#lib/paraglide/messages';
import { PDFDocument, rgb, StandardFonts, PDFPage, PDFFont, PDFName, PDFString } from 'pdf-lib';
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
	resolveDocumentLayout,
	squareInPoints,
	textInPoints,
	type BoxPlacement,
	type DocumentLayout,
	type SquarePlacement,
	type TextPlacement
} from '#lib/helpers/documentLayout';
import { CODE_CAPTION, codeCaptionBaselines, codeCaptionSize } from '#lib/helpers/codeCaption';
import { fitQrSquare, minQrSide, qrMatrix, type PdfSquare } from '#lib/helpers/qrSize';
import { drawQr } from '#lib/api/pdfQr';
import { embedTextFont, type TextFont } from '#lib/api/pdfTextFont';
import { logger } from '#lib/logger';
import { drawPaperPage } from '#lib/paperScan/drawPaper';
import { pageAreas, type PostalDocument, type PrintedPage } from '#lib/paperScan/pageAreas';
import { measurePrintedInk } from './measurePrintedInk';

/**
 * Signs the codes the pages of a person's application documents carry, one per page in the order
 * given (`issueDocumentCodes`).
 */
export type IssueDocumentCodes = (pages: PrintedPage[]) => Promise<string[]>;

export interface ParticipantData {
	id: string;
	name: string;
	address: string;
	birthday: string;
}

export interface RecipientData {
	name: string;
	address: string;
	zip: string;
	city: string;
	country: string;
}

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

interface PageStyles {
	margin: { left: number; right: number; top: number; bottom: number };
	colors: {
		gray: { r: number; g: number; b: number };
		black: { r: number; g: number; b: number };
		blue: { r: number; g: number; b: number }; // Added blue color
	};
	fontSize: { title: number; heading: number; normal: number };
	lineHeight: { normal: number };
}

const defaultStyles: PageStyles = {
	margin: { left: 70, right: 40, top: 40, bottom: 20 },
	colors: {
		gray: { r: 0.5, g: 0.5, b: 0.5 },
		black: { r: 0, g: 0, b: 0 },
		blue: { r: 0, g: 0.478, b: 1 } // RGB value for a bright blue color (approximating the PDF)
	},
	fontSize: { title: 18, heading: 14, normal: 11 },
	lineHeight: { normal: 1.2 }
};

// Create common utility functions
function createPDFUtils({
	page,
	helvetica,
	styles
}: {
	page: PDFPage;
	helvetica: PDFFont;
	helveticaBold: PDFFont;
	styles: PageStyles;
}) {
	function drawWrappedText({
		text,
		startY,
		font = helvetica,
		indent = 0
	}: {
		text: string;
		startY: number;
		font?: PDFFont;
		indent?: number;
	}): number {
		let currentY = startY;
		const words = text.split(' ');
		let currentLine = '';
		const { width } = page.getSize();
		const maxWidth = width - styles.margin.left - styles.margin.right - indent;

		words.forEach((word) => {
			const testLine = currentLine + (currentLine ? ' ' : '') + word;
			const lineWidth = font.widthOfTextAtSize(testLine, styles.fontSize.normal);

			if (lineWidth > maxWidth) {
				page.drawText(currentLine, {
					x: styles.margin.left + indent,
					y: currentY,
					size: styles.fontSize.normal,
					font: font,
					color: rgb(0, 0, 0)
				});
				currentY -= styles.fontSize.normal * styles.lineHeight.normal;
				currentLine = word;
			} else {
				currentLine = testLine;
			}
		});

		if (currentLine) {
			page.drawText(currentLine, {
				x: styles.margin.left + indent,
				y: currentY,
				size: styles.fontSize.normal,
				font: font,
				color: rgb(0, 0, 0)
			});
		}

		return currentY;
	}

	return {
		drawWrappedText,

		drawCheckbox({
			x,
			y,
			text,
			size = 10
		}: {
			x: number;
			y: number;
			text: string;
			size?: number;
		}): number {
			// Draw checkbox
			page.drawRectangle({
				x,
				y,
				width: size,
				height: size,
				borderWidth: 1,
				borderColor: rgb(0, 0, 0),
				color: rgb(1, 1, 1),
				opacity: 0
			});

			// Draw text with proper spacing
			const textY = y + 2; // Align text with checkbox center
			return drawWrappedText({ text, startY: textY, font: helvetica, indent: size + 5 });
		},

		drawFoldMarks() {
			const { height } = page.getSize();
			const foldHeight = 1; // Height of the fold mark

			const marks = [
				{ y: 105, width: 15 },
				{ y: 148.5, width: 20 },
				{ y: 210, width: 15 }
			];

			marks.forEach((mark) => {
				page.drawRectangle({
					x: 0,
					y: height - millimeterToPixel(mark.y),
					width: mark.width,
					height: foldHeight,
					color: rgb(0, 0, 0)
				});
			});
		}
	};
}

function millimeterToPixel(mm: number): number {
	const A4_PIXELS = 841.89; // A4 height in pixels
	const A4_MM = 297; // A4 height in mm
	return Math.round((mm * A4_PIXELS) / A4_MM);
}

interface PDFFonts {
	helvetica: PDFFont;
	helveticaBold: PDFFont;
	courier: PDFFont;
	custfont: PDFFont;
	custfontBold: PDFFont;
	/** Space Mono with Go Noto behind it: what people typed is drawn in this. */
	text: TextFont;
}

/** Embeds the standard fonts and the custom font into a document. */
async function embedFonts({
	pdfDoc,
	texts
}: {
	pdfDoc: PDFDocument;
	texts: readonly string[];
}): Promise<PDFFonts> {
	const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
	const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
	const courier = await pdfDoc.embedFont(StandardFonts.Courier);
	//Load custom font

	const custfont = await embedSpaceMono({ pdfDoc, weight: 'Regular' });
	const custfontBold = await embedSpaceMono({ pdfDoc, weight: 'Bold' });
	const text = await embedTextFont({ pdf: pdfDoc, primary: custfont, weight: 'regular', texts });
	return { helvetica, helveticaBold, courier, custfont, custfontBold, text };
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

/** A generator that turns a template document into a finished one. */
interface PDFPageGenerator {
	generate(): Promise<PDFDocument>;
}

/**
 * The shared flow of every generator: embed the fonts, let `generateContent` draw, then mark the
 * folds on every page.
 */
function createPDFPageGenerator({
	pdfDoc,
	styles,
	texts,
	generateContent,
	foldMarks = true
}: {
	pdfDoc: PDFDocument;
	styles: PageStyles;
	/** Everything `generateContent` writes in `fonts.text`: decides which fallbacks are fetched. */
	texts: readonly string[];
	generateContent: (fonts: PDFFonts) => Promise<void>;
	/** Letters get fold marks; a certificate is not folded. */
	foldMarks?: boolean;
}): PDFPageGenerator {
	return {
		async generate(): Promise<PDFDocument> {
			const fonts = await embedFonts({ pdfDoc, texts });
			await generateContent(fonts);
			if (!foldMarks) return pdfDoc;
			for (const page of pdfDoc.getPages()) {
				const utils = createPDFUtils({
					page,
					helvetica: fonts.helvetica,
					helveticaBold: fonts.helveticaBold,
					styles
				});
				utils.drawFoldMarks();
			}
			return pdfDoc;
		}
	};
}

/** A generator that fills a participant's details into the first page of a template. */
function createParticipantFormGenerator({
	pdfDoc,
	styles,
	participantData,
	texts,
	generateContent
}: {
	pdfDoc: PDFDocument;
	styles: PageStyles;
	participantData: ParticipantData;
	texts: readonly string[];
	generateContent: (form: ParticipantForm, fonts: PDFFonts) => Promise<void>;
}): PDFPageGenerator {
	const page = pdfDoc.getPage(0);
	const { width, height } = page.getSize();
	return createPDFPageGenerator({
		pdfDoc,
		styles,
		texts,
		generateContent: async (fonts) => {
			await generateContent(
				{
					page,
					participantData,
					/** Writes one form field value in the custom font where the layout places it, if it does. */
					drawField({ text, placement }) {
						if (isHidden(placement)) return;
						const at = textInPoints({ placement, width, height });
						fonts.text.draw({
							page,
							text,
							x: at.x,
							y: at.baseline,
							size: at.size,
							color: rgb(0, 0, 0)
						});
					}
				},
				fonts
			);
		}
	});
}

interface ParticipantForm {
	page: PDFPage;
	participantData: ParticipantData;
	drawField(args: { text: string; placement: TextPlacement }): void;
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

function createContractGenerator({
	pdfDoc,
	styles,
	recipientData,
	participantData,
	layout
}: {
	pdfDoc: PDFDocument;
	styles: PageStyles;
	recipientData: RecipientData;
	participantData: ParticipantData;
	layout: DocumentLayout<'contract'>;
}): PDFPageGenerator {
	const address = [
		recipientData.name,
		recipientData.address,
		`${recipientData.zip} ${recipientData.city}`,
		recipientData.country
	];
	return createParticipantFormGenerator({
		pdfDoc,
		styles,
		participantData,
		texts: [...address, participantData.name, participantData.birthday],
		generateContent: async ({ page, drawField }, fonts) => {
			const { width, height } = page.getSize();
			// The address the letter goes to, a line at a time, where the envelope's window is.
			const recipient = textInPoints({ placement: layout.recipient, width, height });
			const lineHeight = recipient.size * 1.36;
			(isHidden(layout.recipient) ? [] : address).forEach((line, index) => {
				fonts.text.draw({
					page,
					text: line,
					x: recipient.x,
					y: recipient.baseline - index * lineHeight,
					size: recipient.size,
					color: rgb(0, 0, 0)
				});
			});

			drawField({ text: participantData.name, placement: layout.name });
			drawField({ text: participantData.birthday, placement: layout.birthday });
		}
	});
}

/** A consent form: name and birthday, and the address where the form has a field for it. */
function createConsentGenerator({
	pdfDoc,
	styles,
	participantData,
	layout
}: {
	pdfDoc: PDFDocument;
	styles: PageStyles;
	participantData: ParticipantData;
	layout: { name: TextPlacement; birthday: TextPlacement; address?: TextPlacement };
}): PDFPageGenerator {
	return createParticipantFormGenerator({
		pdfDoc,
		styles,
		participantData,
		texts: [participantData.name, participantData.birthday, participantData.address],
		generateContent: async ({ drawField }) => {
			drawField({ text: participantData.name, placement: layout.name });
			drawField({ text: participantData.birthday, placement: layout.birthday });
			if (layout.address) {
				drawField({ text: participantData.address, placement: layout.address });
			}
		}
	});
}

function toRomanNumeral(num: number): string {
	const romanNumerals: [number, string][] = [
		[10, 'x'],
		[9, 'ix'],
		[5, 'v'],
		[4, 'iv'],
		[1, 'i']
	];
	let result = '';
	for (const [value, numeral] of romanNumerals) {
		while (num >= value) {
			result += numeral;
			num -= value;
		}
	}
	return result;
}

/** A postal document's layout: every one has the footer (code and page number) and the fields. */
type PostalLayout =
	DocumentLayout<'contract'> | DocumentLayout<'guardianConsent'> | DocumentLayout<'mediaConsent'>;

/** One main page: which page of which document's template it is, and that document's layout. */
type MainPage = { document: PostalDocument; page: number; layout: PostalLayout };

/** The page number, right-aligned in the area the layout keeps for it, its size the area's. */
function drawPageNumber({
	page,
	font,
	text,
	placement
}: {
	page: PDFPage;
	font: PDFFont;
	text: string;
	placement: BoxPlacement;
}) {
	const { width, height } = page.getSize();
	const box = boxInPoints({ placement, width, height });
	const boxHeight = box.top - box.bottom;
	const size = Math.max(6, Math.min(10, boxHeight * 0.8));
	page.drawText(text, {
		x: box.left + box.width - font.widthOfTextAtSize(text, size),
		// capitals are about 0.7 of the size high: centred in the area
		y: box.bottom + (boxHeight - size * 0.7) / 2,
		size,
		font,
		color: rgb(0, 0, 0)
	});
}

/**
 * The person's id and, below it, their name, each centred below the code (`#lib/helpers/codeCaption`)
 * and kept on the page.
 */
function drawCodeCaption({
	page,
	font,
	name,
	id,
	square
}: {
	page: PDFPage;
	font: TextFont;
	name: string;
	id: string;
	square: PdfSquare;
}) {
	const lines = [id, name];
	const baselines = codeCaptionBaselines({ square, lines: lines.length });
	lines.forEach((line, index) => {
		const size = codeCaptionSize({
			width: font.width({ text: line, size: CODE_CAPTION.size }),
			side: square.side
		});
		const lineWidth = font.width({ text: line, size });
		const centred = square.left + (square.side - lineWidth) / 2;
		font.draw({
			page,
			text: line,
			x: Math.max(0, Math.min(centred, page.getWidth() - lineWidth)),
			y: baselines[index],
			size,
			color: rgb(0, 0, 0)
		});
	});
}

/**
 * Numbers the pages and puts each main page's signed code (`codes`, one per main page), with the
 * person's id and name below it, where that page's document places it, with the alignment marks
 * and the page's fields to read off a scan (`#lib/paperScan/drawPaper`). The appendix (the terms and conditions) is numbered in roman numerals, where `appendixPageNumber`
 * says. Codes are plain: printed at home and scanned back, black on white reads best.
 */
// fallow-ignore-next-line complexity
async function numerateDocument({
	pdfDoc,
	participantId,
	participantName,
	mainPages,
	codes,
	appendixPageNumber
}: {
	pdfDoc: PDFDocument;
	participantId: string;
	participantName: string;
	mainPages: MainPage[];
	codes: string[];
	appendixPageNumber: BoxPlacement;
}) {
	const pages = pdfDoc.getPages();
	const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
	const caption = await embedTextFont({
		pdf: pdfDoc,
		primary: await embedSpaceMono({ pdfDoc, weight: 'Regular' }),
		weight: 'regular',
		texts: [participantName, participantId]
	});
	const mainPageCount = mainPages.length;
	const appendixPageCount = pages.length - mainPageCount;

	for (const [index, page] of pages.entries()) {
		const at = mainPages.at(index);
		const code = codes.at(index);
		if (!at || !code) {
			const appendixIndex = index - mainPageCount + 1;
			drawPageNumber({
				page,
				font: helvetica,
				text: `${toRomanNumeral(appendixIndex)} / ${toRomanNumeral(appendixPageCount)}`,
				placement: appendixPageNumber
			});
			continue;
		}
		drawPaperPage({ page, document: at.document, layout: at.layout, pageIndex: at.page });
		const square = await placeQrCode({
			pdfDoc,
			page,
			text: codeLink(code),
			placement: at.layout.code,
			minSide: DOCUMENT_ELEMENTS.contract.code.minSide,
			corporate: false
		});
		drawCodeCaption({ page, font: caption, name: participantName, id: participantId, square });
		drawPageNumber({
			page,
			font: helvetica,
			text: `${index + 1} / ${mainPageCount}`,
			placement: at.layout.pageNumber
		});
	}
}

function createCertificateGenerator({
	pdfDoc,
	styles,
	data,
	layout,
	corporate
}: {
	pdfDoc: PDFDocument;
	styles: PageStyles;
	data: ParticipantCertificateData;
	layout: DocumentLayout<'certificate'>;
	corporate: boolean;
}): PDFPageGenerator {
	const page = pdfDoc.getPage(0);
	return createPDFPageGenerator({
		pdfDoc,
		styles,
		texts: [
			data.fullName ?? '',
			...(data.sessions ?? []),
			m.certificateVerify(),
			m.certificateSessionsHeading()
		],
		generateContent: async ({ text: font }) => {
			if (!data.fullName) {
				throw new Error('Full name is required for the certificate');
			}
			if (!data.code) {
				throw new Error('The signed code is required for the certificate');
			}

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
		},
		foldMarks: false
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

/** Copies every page of `source` to the end of `target`. */
async function appendPages({ target, source }: { target: PDFDocument; source: PDFDocument }) {
	const copiedPages = await target.copyPages(source, source.getPageIndices());
	copiedPages.forEach((page) => {
		target.addPage(page);
	});
}

// Main function to generate complete PDF
async function generateCompletePostalRegistrationPDF({
	isOfAge,
	participant,
	issueCodes,
	recipient,
	contract,
	guardianAgreement,
	medialAgreement,
	termsAndConditions,
	layouts
}: {
	isOfAge: boolean;
	participant: ParticipantData;
	issueCodes: IssueDocumentCodes;
	recipient: RecipientData;
	contract: string;
	guardianAgreement: string;
	medialAgreement: string;
	termsAndConditions: string;
	/** `conference.documentLayouts`: where the team placed the fields; the defaults otherwise. */
	layouts: unknown;
}): Promise<Uint8Array> {
	const contractLayout = resolveDocumentLayout({ document: 'contract', stored: layouts });
	const guardianLayout = resolveDocumentLayout({ document: 'guardianConsent', stored: layouts });
	const mediaLayout = resolveDocumentLayout({ document: 'mediaConsent', stored: layouts });

	// Each main document with the layout its pages' footers follow; the guardian consent only for
	// a minor
	const mainDocuments: {
		generator: PDFPageGenerator;
		document: PostalDocument;
		layout: PostalLayout;
	}[] = [
		{
			generator: createContractGenerator({
				pdfDoc: await loadTemplate(contract),
				styles: defaultStyles,
				recipientData: recipient,
				participantData: participant,
				layout: contractLayout
			}),
			document: 'contract',
			layout: contractLayout
		}
	];
	if (!isOfAge) {
		mainDocuments.push({
			generator: createConsentGenerator({
				pdfDoc: await loadTemplate(guardianAgreement),
				styles: defaultStyles,
				participantData: participant,
				layout: guardianLayout
			}),
			document: 'guardianConsent',
			layout: guardianLayout
		});
	}
	mainDocuments.push({
		generator: createConsentGenerator({
			pdfDoc: await loadTemplate(medialAgreement),
			styles: defaultStyles,
			participantData: participant,
			layout: mediaLayout
		}),
		document: 'mediaConsent',
		layout: mediaLayout
	});

	const mergedPdfDoc = await PDFDocument.create();
	const mainPages: MainPage[] = [];
	for (const { generator, document, layout } of mainDocuments) {
		const pdf = await generator.generate();
		await appendPages({ target: mergedPdfDoc, source: pdf });
		for (let page = 0; page < pdf.getPageCount(); page++) {
			mainPages.push({ document, page, layout });
		}
	}
	// everything but the codes, marks and footers is drawn: what is in a field now is print
	const sizes = mainPages.map((_, index) => mergedPdfDoc.getPage(index).getSize());
	const printedInk = await measurePrintedInk({
		bytes: await mergedPdfDoc.save(),
		pages: mainPages.map(
			({ document, page, layout }, index) =>
				pageAreas({ document, layout, page, size: sizes[index] }).areas
		)
	});
	const codes = await issueCodes(
		mainPages.map(({ document, page }, index) => ({
			document,
			page,
			...sizes[index],
			printedInk: printedInk[index]
		}))
	);

	await appendPages({ target: mergedPdfDoc, source: await loadTemplate(termsAndConditions) });

	// Add page numbers, participant name, the signed code, and participant ID to each page
	await numerateDocument({
		pdfDoc: mergedPdfDoc,
		participantId: participant.id,
		participantName: participant.name,
		mainPages,
		codes,
		appendixPageNumber: contractLayout.pageNumber
	});

	// Merge all pages into a single PDF
	const mergedPdfBytes = await mergedPdfDoc.save();
	return mergedPdfBytes;
}

/** A stored template as the API selects it; missing until the team uploads one. */
type TemplateFile = { url: string } | null | undefined;

/** The four templates a postal registration is built from, as a conference selects them. */
interface PostalTemplateFiles {
	contractFile?: TemplateFile;
	guardianConsentFile?: TemplateFile;
	mediaConsentFile?: TemplateFile;
	termsAndConditionsFile?: TemplateFile;
	/** Where the team placed the fields on them (`conference.documentLayouts`). */
	documentLayouts?: unknown;
}

/** The template's URL, or a toast naming what is missing and an error when there is none. */
function requireContent({
	file,
	missingMessage
}: {
	file: TemplateFile;
	missingMessage: string;
}): string {
	if (file) return file.url;
	toast.error(missingMessage);
	throw new Error('Missing required PDF content');
}

// Export function for usage
export async function downloadCompletePostalRegistrationPDF({
	isOfAge,
	participant,
	issueCodes,
	recipient,
	templates,
	fileName = 'postal_registration.pdf'
}: {
	isOfAge: boolean;
	participant: ParticipantData;
	/** Signs the codes the pages carry, drawn as QR codes of their links. */
	issueCodes: IssueDocumentCodes;
	recipient: RecipientData;
	templates: PostalTemplateFiles;
	fileName?: string;
}): Promise<void> {
	const contractContent = requireContent({
		file: templates.contractFile,
		missingMessage: m.pdfMissingContract()
	});
	const guardianContent = requireContent({
		file: templates.guardianConsentFile,
		missingMessage: m.pdfMissingGuardianAgreement()
	});
	const mediaContent = requireContent({
		file: templates.mediaConsentFile,
		missingMessage: m.pdfMissingMediaAgreement()
	});
	const termsContent = requireContent({
		file: templates.termsAndConditionsFile,
		missingMessage: m.pdfMissingTerms()
	});
	try {
		const pdfBytes = await generateCompletePostalRegistrationPDF({
			isOfAge,
			participant,
			issueCodes,
			recipient,
			contract: contractContent,
			guardianAgreement: guardianContent,
			medialAgreement: mediaContent,
			termsAndConditions: termsContent,
			layouts: templates.documentLayouts
		});

		downloadPDF({ bytes: pdfBytes, filename: fileName });
	} catch (error) {
		logger.error('Error generating registration form', error);
		throw error;
	}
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
	const pageGenerator = createCertificateGenerator({
		pdfDoc: await loadTemplate(certificate),
		styles: defaultStyles,
		data,
		layout,
		corporate
	});

	const pdf = await pageGenerator.generate();

	// Merge all pages into a single PDF
	const pdfBytes = await pdf.save();
	return pdfBytes;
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
		logger.error('Error generating registration form', error);
		throw error;
	}
}
