// @vitest-environment node
import { PDFDocument } from 'pdf-lib';
import { describe, expect, test } from 'vitest';
import { SHEET_MARKERS, SHEET_PAGE, sheetAreas } from '#lib/documents/guardianSheet';
import { drawGuardianSheetLines } from '#lib/documents/guardianSheetDraw';
import { POINTS_PER_MM } from '#lib/helpers/documentLayout';
import { findMarkers } from './markers';
import { renderPdfPage, TEST_BLOCK_TOP, type Pixels } from './scanSimulation';

const DPI = 150;
const perMm = DPI / 25.4;

/** A guardian sheet for two guardians with its marks and lines, rendered. */
async function drawnSheet() {
	const pdf = await PDFDocument.create();
	const page = pdf.addPage([SHEET_PAGE.width * POINTS_PER_MM, SHEET_PAGE.height * POINTS_PER_MM]);
	drawGuardianSheetLines({ page, guardianCount: 2, top: TEST_BLOCK_TOP });
	return renderPdfPage({ bytes: await pdf.save(), dpi: DPI });
}

/** The darkest pixel in a box of the picture, given in millimetres. */
function darkest({
	picture,
	box
}: {
	picture: Pixels;
	box: { x: number; y: number; width: number; height: number };
}) {
	let value = 255;
	for (let y = Math.floor(box.y * perMm); y <= (box.y + box.height) * perMm; y++) {
		for (let x = Math.floor(box.x * perMm); x <= (box.x + box.width) * perMm; x++) {
			value = Math.min(value, picture.data[(y * picture.width + x) * 4]);
		}
	}
	return value;
}

describe('drawAlignmentMarks', () => {
	test('puts the four marks where the page data says, and they are found again', async () => {
		const found = findMarkers(await drawnSheet());
		expect(found).not.toBeNull();
		found?.forEach((center, corner) => {
			expect(center.x / perMm).toBeCloseTo(SHEET_MARKERS[corner].x, 0);
			expect(center.y / perMm).toBeCloseTo(SHEET_MARKERS[corner].y, 0);
		});
	});

	test('leaves the fields read above the lines white', async () => {
		const picture = await drawnSheet();
		for (const area of sheetAreas({ count: 2, top: TEST_BLOCK_TOP }).areas) {
			expect(darkest({ picture, box: area }), area.field).toBe(255);
		}
	});
});
