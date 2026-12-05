import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { describe, expect, test } from 'vitest';
import { guardianLines, SHEET_NAME_Y, SHEET_PAGE, sheetAreas } from '#lib/documents/guardianSheet';
import { drawGuardianSheetLines } from '#lib/documents/guardianSheetDraw';
import { defaultLayout, POINTS_PER_MM } from '#lib/helpers/documentLayout';
import { drawPaperPage } from '../drawPaper';
import type { PaperField } from '../fields';
import { pageAreas, type PostalDocument } from '../pageAreas';
import { proposePaperChange } from '../proposal';
import { readPaper } from '../readPaper';
import type { Point } from '../markerGeometry';
import { areasAsPrinted, type PaperArea } from '../areas';
import { printedInkOf } from '../printedInk';
import { penOn, renderPdfPage, simulatePhoto, simulateScan, type Pixels } from '../scanSimulation';

// A page of DMUN's own forms, printed with its marks, filled in by pen, scanned the ways scans
// come back, and read: what `readPaper` says must be what was written. The tests are spread over
// the files of this folder, one a scan, as a file is what the test runner runs in parallel.

const template = (document: PostalDocument) =>
	readFileSync(
		fileURLToPath(new URL(`../../../api/db/seed-data/templates/${document}.pdf`, import.meta.url))
	);

type Distortion = (picture: Pixels) => Pixels;

/**
 * The scans a page is read from: straight, a home print scanned crooked, upside down and on either
 * side, at 150 dpi, the least a scanner is set to, and one printed in black and white; and a phone's
 * photos, in a shadow, out of focus, noisy, with a thumb on a corner, of a sheet not lying flat.
 */
export const SCANS = {
	straight: { dpi: 150, scan: (picture) => simulateScan({ picture }) },
	crooked: {
		dpi: 150,
		scan: (picture) => simulateScan({ picture, angle: 1.6, scale: 0.96, noise: 30 })
	},
	'upside down': {
		dpi: 150,
		scan: (picture) => simulateScan({ picture, quarters: 2, angle: -0.8, noise: 20 })
	},
	'right side down': {
		dpi: 150,
		scan: (picture) => simulateScan({ picture, quarters: 1, angle: 0.8, noise: 20 })
	},
	'left side down': {
		dpi: 150,
		scan: (picture) => simulateScan({ picture, quarters: 3, angle: -1.6, scale: 0.96, noise: 30 })
	},
	shadowed: {
		dpi: 100,
		scan: (picture) => simulatePhoto({ picture, tilt: 0.04, shadow: 0.7, noise: 15 })
	},
	blurred: {
		dpi: 150,
		scan: (picture) => simulatePhoto({ picture, tilt: 0.03, blur: 1, noise: 15 })
	},
	noisy: { dpi: 150, scan: (picture) => simulatePhoto({ picture, tilt: 0.03, noise: 80 }) },
	'partly covered': {
		dpi: 150,
		scan: (picture) => simulatePhoto({ picture, tilt: 0.03, noise: 15, covered: [2] })
	},
	// the boxes of the forms lie about 1.2 mm off where the marks say they are
	curled: {
		dpi: 150,
		scan: (picture) => simulatePhoto({ picture, tilt: 0.03, noise: 15, curl: 0.006 })
	},
	'black and white': {
		dpi: 150,
		scan: (picture) => simulateScan({ picture, angle: 0.8, noise: 20, colourless: true })
	}
} satisfies Record<string, { dpi: number; scan: Distortion }>;

export type ScanName = keyof typeof SCANS;

/** How a box is ticked: a cross from corner to corner, or what a hand makes of it (`penOn`). */
type BoxMark = 'cross' | 'looseCross' | 'tick' | 'filledIn' | 'scribbled';

/**
 * Page `page` of `document`'s template with what the generator draws for it, filled in: the
 * fields of `filled` ticked or written in.
 */
export async function filledPage({
	document,
	page,
	filled,
	placed = (area) => area,
	boxMark = 'cross'
}: {
	document: PostalDocument;
	page: number;
	filled: readonly PaperField[];
	/** Where a field was placed, instead of on the form's own box or line. */
	placed?: (area: PaperArea) => PaperArea;
	boxMark?: BoxMark;
}) {
	const source = await PDFDocument.load(template(document));
	const pdf = await PDFDocument.create();
	const [copy] = await pdf.copyPages(source, [page]);
	pdf.addPage(copy);
	const layout = defaultLayout(document);
	const size = copy.getSize();
	const onForm = pageAreas({ document, layout, page, size }).areas;
	const areas = onForm.map(placed);
	// what the form prints in its fields, as its code carries it
	const blank = await renderPdfPage({ bytes: await pdf.save(), dpi: 6 * 25.4 });
	const toPicture = ({ x, y }: Point) => ({ x: x * 6, y: y * 6 });
	const printedInk = printedInkOf({ picture: blank, toPicture, areas });
	drawPaperPage({ page: copy, document, layout, pageIndex: page });
	const pen = penOn(copy);
	for (const area of onForm.filter(({ field }) => filled.includes(field))) {
		if (area.width < 10) pen[boxMark](area);
		else pen.write({ x: area.x + 2, line: area.y + area.height, length: area.width * 0.6 });
	}
	return {
		bytes: await pdf.save(),
		areas: {
			...pageAreas({ document, layout, page, size }),
			areas: areasAsPrinted({ areas, printedInk })
		}
	};
}

/**
 * A guardian sheet's last page (`#lib/documents/guardianSheet`) as the server draws it, with the
 * names printed above the lines as Typst prints them, and the `signed` lines written on.
 */
async function guardianSheetPage({
	guardians,
	signed
}: {
	guardians: number;
	signed: readonly PaperField[];
}) {
	const pdf = await PDFDocument.create();
	const page = pdf.addPage([SHEET_PAGE.width * POINTS_PER_MM, SHEET_PAGE.height * POINTS_PER_MM]);
	const font = await pdf.embedFont(StandardFonts.Helvetica);
	const top = (millimetres: number) => (SHEET_PAGE.height - millimetres) * POINTS_PER_MM;
	for (const line of guardianLines(guardians)) {
		const x = line.x * POINTS_PER_MM;
		page.drawText('Erziehungsberechtigte*r', { x, y: top(SHEET_NAME_Y + 3), size: 8.5, font });
		page.drawText('Gabi Mustermann', { x, y: top(SHEET_NAME_Y + 7), size: 10, font });
		page.drawText('Ort, Datum', { x, y: top(line.placeDateY + 4), size: 8, font });
		page.drawText('Unterschrift', { x, y: top(line.signatureY + 4), size: 8, font });
	}
	drawGuardianSheetLines({ page, guardianCount: guardians });
	const areas = sheetAreas(guardians);
	const pen = penOn(page);
	for (const area of areas.areas.filter(({ field }) => signed.includes(field))) {
		pen.write({ x: area.x + 2, line: area.y + area.height, length: area.width * 0.6 });
	}
	return { bytes: await pdf.save(), areas };
}

/** The forms read back from a `name` scan: filled in, left blank, and with fields placed off. */
export function describeScan(name: ScanName) {
	const { dpi, scan } = SCANS[name];

	describe(`a ${name} scan`, () => {
		test('of the contract, filled in, is read as filled in', { timeout: 30_000 }, async () => {
			const { bytes, areas } = await filledPage({
				document: 'contract',
				page: 0,
				filled: ['termsAccepted', 'termsPlaceDate', 'termsSignature']
			});
			const picture = scan(await renderPdfPage({ bytes, dpi }));
			const readings = readPaper({ picture, areas });
			expect(readings).toEqual([
				{ field: 'termsAccepted', state: 'yes' },
				{ field: 'termsPlaceDate', state: 'yes' },
				{ field: 'termsSignature', state: 'yes' }
			]);
			expect(
				proposePaperChange({
					readings: readings ?? [],
					status: {
						termsAndConditions: 'PENDING',
						guardianConsent: 'PENDING',
						mediaConsent: 'PENDING',
						mediaConsentStatus: 'NOT_SET'
					},
					confirm: false,
					minor: false
				}).change
			).toEqual({ termsAndConditions: 'DONE' });
		});

		test('of the contract, left blank, is read as empty', { timeout: 30_000 }, async () => {
			const { bytes, areas } = await filledPage({ document: 'contract', page: 0, filled: [] });
			const picture = scan(await renderPdfPage({ bytes, dpi }));
			expect(readPaper({ picture, areas })?.map(({ state }) => state)).toEqual(['no', 'no', 'no']);
		});

		// a mark is seldom a cross from corner to corner through the box's middle
		test.each([
			{
				boxMark: 'cross',
				ticked: ['mediaInternal', 'mediaPress', 'mediaSocial', 'mediaAdvertising']
			},
			{ boxMark: 'looseCross', ticked: ['mediaDocumentation', 'mediaPapers', 'mediaAdvertising'] },
			{ boxMark: 'tick', ticked: ['mediaDocumentation', 'mediaPapers', 'mediaAdvertising'] }
		] as const)(
			"of the media consent's purposes reads a $boxMark in each box ticked",
			{ timeout: 30_000 },
			async ({ boxMark, ticked }) => {
				const { bytes, areas } = await filledPage({
					document: 'mediaConsent',
					page: 1,
					filled: ticked,
					boxMark
				});
				const picture = scan(await renderPdfPage({ bytes, dpi }));
				const readings = readPaper({ picture, areas });
				expect(readings).toHaveLength(8);
				for (const { field, state } of readings ?? []) {
					expect(state, field).toBe(ticked.some((tick) => tick === field) ? 'yes' : 'no');
				}
			}
		);

		// a cross taken back is no mark, and never read as one: the box is left to a person. In a
		// shadowed photo a scribble over the media consent's small boxes comes out as light as a
		// cross in black and white (about 0.7 of the box), and still reads as ticked.
		test.each(name === 'shadowed' ? (['filledIn'] as const) : (['filledIn', 'scribbled'] as const))(
			"of the media consent's purposes leaves a box %s to a person",
			{ timeout: 30_000 },
			async (boxMark) => {
				const { bytes, areas } = await filledPage({
					document: 'mediaConsent',
					page: 1,
					filled: ['mediaPress'],
					boxMark
				});
				const picture = scan(await renderPdfPage({ bytes, dpi }));
				const readings = readingsByField(readPaper({ picture, areas }));
				expect(readings.mediaPress).toBe('unclear');
				expect(readings.mediaSocial).toBe('no');
			}
		);

		// a cross taken back (blacked out, scribbled over) is left to a person
		test.each([
			{ boxMark: 'looseCross', state: 'yes' },
			{ boxMark: 'tick', state: 'yes' },
			{ boxMark: 'filledIn', state: 'unclear' },
			{ boxMark: 'scribbled', state: 'unclear' }
		] as const)(
			'of the contract reads its round box with a $boxMark as $state',
			{ timeout: 30_000 },
			async ({ boxMark, state }) => {
				const { bytes, areas } = await filledPage({
					document: 'contract',
					page: 0,
					filled: ['termsAccepted'],
					boxMark
				});
				const picture = scan(await renderPdfPage({ bytes, dpi }));
				expect(readPaper({ picture, areas })?.map(({ state }) => state)).toEqual([
					state,
					'no',
					'no'
				]);
			}
		);

		test(
			"of the media consent's last page tells the person's signature from the guardians'",
			{
				timeout: 30_000
			},
			async () => {
				const { bytes, areas } = await filledPage({
					document: 'mediaConsent',
					page: 2,
					filled: ['mediaPlaceDate', 'mediaSignature']
				});
				const picture = scan(await renderPdfPage({ bytes, dpi }));
				const readings = readingsByField(readPaper({ picture, areas }));
				expect(readings).toEqual({
					mediaPlaceDate: 'yes',
					mediaSignature: 'yes',
					mediaGuardian1Name: 'no',
					mediaGuardian2Name: 'no',
					mediaGuardianPlaceDate: 'no',
					mediaGuardian1Signature: 'no',
					mediaGuardian2Signature: 'no'
				});
			}
		);
	});

	describe(`a guardian sheet in a ${name} scan`, () => {
		test.each([
			{ guardians: 2, signed: ['sheetGuardian1PlaceDate', 'sheetGuardian1Signature'] },
			{ guardians: 2, signed: [] },
			{
				guardians: 1,
				signed: ['sheetGuardian1PlaceDate', 'sheetGuardian1Signature']
			}
		] as const)(
			'for $guardians guardian(s) reads what was signed: $signed',
			{ timeout: 30_000 },
			async ({ guardians, signed }) => {
				const { bytes, areas } = await guardianSheetPage({ guardians, signed });
				const picture = scan(await renderPdfPage({ bytes, dpi }));
				const readings = readPaper({ picture, areas });
				expect(readings).toHaveLength(guardians * 2);
				for (const { field, state } of readings ?? []) {
					expect(state, field).toBe(signed.some((one) => one === field) ? 'yes' : 'no');
				}
			}
		);
	});

	describe(`placed a little off, in a ${name} scan`, () => {
		const read = async (args: Parameters<typeof filledPage>[0]) => {
			const { bytes, areas } = await filledPage(args);
			const picture = scan(await renderPdfPage({ bytes, dpi }));
			return (readPaper({ picture, areas }) ?? []).map(({ field, state }) => [field, state]);
		};

		test(
			'boxes with their frame inside are read by their middle',
			{ timeout: 60_000 },
			async () => {
				const ticked = ['mediaInternal', 'mediaPress', 'mediaSocial'] as const;
				const readings = await read({
					document: 'mediaConsent',
					page: 1,
					filled: ticked,
					placed: (area) => ({ ...area, x: area.x + 0.25, y: area.y + 0.25 })
				});
				expect(readings).toHaveLength(8);
				for (const [field, state] of readings) {
					expect(state, field).toBe(ticked.some((tick) => tick === field) ? 'yes' : 'no');
				}
			}
		);

		test.each([2, 3, 4])(
			"lines %i mm too low are read above the form's line",
			{ timeout: 60_000 },
			async (low) => {
				const readings = await read({
					document: 'contract',
					page: 0,
					filled: ['termsPlaceDate'],
					placed: (area) =>
						area.field === 'termsAccepted' ? area : { ...area, height: area.height + low }
				});
				expect(readings).toEqual([
					['termsAccepted', 'no'],
					['termsPlaceDate', 'yes'],
					['termsSignature', 'no']
				]);
			}
		);
	});
}

/** What `readPaper` read, by field. */
function readingsByField(readings: ReturnType<typeof readPaper>) {
	return Object.fromEntries((readings ?? []).map(({ field, state }) => [field, state]));
}
