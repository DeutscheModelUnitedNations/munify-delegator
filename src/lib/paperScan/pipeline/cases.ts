import { PDFDocument, StandardFonts } from 'pdf-lib';
import { describe, expect, test } from 'vitest';
import { guardianLines, SHEET_PAGE, sheetAreas } from '#lib/documents/guardianSheet';
import { drawGuardianSheetLines } from '#lib/documents/guardianSheetDraw';
import { POINTS_PER_MM } from '#lib/helpers/documentLayout';
import type { PaperField } from '../fields';
import { readPaper } from '../readPaper';
import {
	penOn,
	renderPdfPage,
	simulatePhoto,
	simulateScan,
	TEST_BLOCK_TOP,
	type Pixels
} from '../scanSimulation';

// A guardian sheet, printed with its marks, signed by pen, scanned the ways scans come back, and
// read: what `readPaper` says must be what was written. The tests are spread over the files of this
// folder, one a scan, as a file is what the test runner runs in parallel.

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
	// the middle of the sheet lies about 1.2 mm off where the marks say it is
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

/**
 * A guardian sheet's signature page (`#lib/documents/guardianSheet`) as the server draws it, with the
 * names printed above the lines as Typst prints them, and the `signed` lines written on.
 */
export async function guardianSheetPage({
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
	for (const line of guardianLines({ count: guardians, top: TEST_BLOCK_TOP })) {
		const x = line.x * POINTS_PER_MM;
		page.drawText('Erziehungsberechtigte*r', { x, y: top(TEST_BLOCK_TOP + 3), size: 8.5, font });
		page.drawText('Gabi Mustermann', { x, y: top(TEST_BLOCK_TOP + 7), size: 10, font });
		page.drawText('Ort, Datum', { x, y: top(line.placeDateY + 4), size: 8, font });
		page.drawText('Unterschrift', { x, y: top(line.signatureY + 4), size: 8, font });
	}
	drawGuardianSheetLines({ page, guardianCount: guardians, top: TEST_BLOCK_TOP });
	const blank = await pdf.save();
	const areas = sheetAreas({ count: guardians, top: TEST_BLOCK_TOP });
	// pdf-lib draws nothing more on a page once its document was saved: the pen gets a copy
	const filled = await PDFDocument.load(blank);
	const pen = penOn(filled.getPage(0));
	for (const area of areas.areas.filter(({ field }) => signed.includes(field))) {
		pen.write({ x: area.x + 2, line: area.y + area.height, length: area.width * 0.6 });
	}
	return { bytes: await filled.save(), areas };
}

/** Guardian sheets read back from a `name` scan: signed and left blank. */
export function describeScan(name: ScanName) {
	const { dpi, scan } = SCANS[name];
	const read = async (args: Parameters<typeof guardianSheetPage>[0]) => {
		const { bytes, areas } = await guardianSheetPage(args);
		return readPaper({ picture: scan(await renderPdfPage({ bytes, dpi })), areas });
	};

	describe(`a guardian sheet in a ${name} scan`, () => {
		test.each([
			{
				guardians: 2,
				signed: [
					'sheetGuardian1PlaceDate',
					'sheetGuardian1Signature',
					'sheetGuardian2PlaceDate',
					'sheetGuardian2Signature'
				]
			},
			{ guardians: 2, signed: ['sheetGuardian1PlaceDate', 'sheetGuardian1Signature'] },
			{ guardians: 2, signed: ['sheetGuardian2Signature'] },
			{ guardians: 2, signed: [] },
			{ guardians: 1, signed: ['sheetGuardian1PlaceDate', 'sheetGuardian1Signature'] },
			{ guardians: 1, signed: [] }
		] satisfies { guardians: number; signed: PaperField[] }[])(
			'for $guardians guardian(s) reads what was signed: $signed',
			{ timeout: 30_000 },
			async ({ guardians, signed }) => {
				const readings = await read({ guardians, signed });
				expect(readings).toHaveLength(guardians * 2);
				for (const { field, state } of readings ?? []) {
					expect(state, field).toBe(signed.some((one) => one === field) ? 'yes' : 'no');
				}
			}
		);
	});
}
