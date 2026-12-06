// @vitest-environment node
import { PDFDocument } from 'pdf-lib';
import { describe, expect, test } from 'vitest';
import { SHEET_PAGE } from '#lib/documents/guardianSheet';
import { drawGuardianSheetLines } from '#lib/documents/guardianSheetDraw';
import { POINTS_PER_MM } from '#lib/helpers/documentLayout';
import { cutPage } from '../cutPage';
import { isBlank } from '../intake/blank';
import { centerOf, locateMarkers, locateMarkersNear, uprightTurn } from '../markers';
import { readPaper } from '../readPaper';
import {
	renderPdfPage,
	simulatePhoto,
	simulateScan,
	TEST_BLOCK_TOP,
	type Pixels
} from '../scanSimulation';
import { guardianSheetPage, SCANS } from './cases';

/** The mean brightness of the outermost `band` pixels all around `picture` (all of it, given its size). */
function edgeBrightness({ picture, band }: { picture: Pixels; band: number }) {
	const { width, height, data } = picture;
	let sum = 0;
	let count = 0;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			if (x >= band && y >= band && x < width - band && y < height - band) continue;
			const at = (y * width + x) * 4;
			sum += (data[at] + data[at + 1] + data[at + 2]) / 3;
			count++;
		}
	}
	return sum / count;
}

describe('a phone photo cut to its page', () => {
	const PHOTOS = [
		{
			name: 'at an angle',
			photo: (picture: Pixels) => simulatePhoto({ picture, tilt: 0.04, noise: 15 })
		},
		{
			name: 'in a shadow',
			photo: (picture: Pixels) => simulatePhoto({ picture, tilt: 0.04, shadow: 0.5, noise: 15 })
		},
		{
			name: 'upside down',
			photo: (picture: Pixels) =>
				simulatePhoto({ picture: simulateScan({ picture, quarters: 2 }), tilt: 0.03, noise: 15 })
		}
	];

	test.each(PHOTOS)(
		'$name is the page alone, upright, and reads as the photo did',
		{ timeout: 30_000 },
		async ({ photo }) => {
			const { bytes, areas } = await guardianSheetPage({
				guardians: 2,
				signed: ['sheetGuardian1Signature', 'sheetGuardian2PlaceDate']
			});
			const picture = photo(await renderPdfPage({ bytes, dpi: 150 }));
			const located = locateMarkers(picture);
			const cut = cutPage({ picture, areas, located });
			if (!cut) throw new Error('The page was not cut out');
			// the page's own proportions, as sharp as the photo shows it
			expect(cut.width / cut.height).toBeCloseTo(areas.page.width / areas.page.height, 2);
			expect(cut.width).toBeGreaterThan(areas.page.width * 5);
			// paper to its edges: nothing of the dark desk around it
			const whole = edgeBrightness({ picture: cut, band: Math.max(cut.width, cut.height) });
			expect(edgeBrightness({ picture: cut, band: 3 })).toBeGreaterThan(whole * 0.95);
			const marks = locateMarkers(cut);
			expect(marks).toHaveLength(4);
			expect(uprightTurn(marks)).toBe(0);
			expect(readPaper({ picture: cut, areas })).toEqual(readPaper({ picture, areas }));
			expect(readPaper({ picture: cut, areas })).toEqual([
				{ field: 'sheetGuardian1PlaceDate', state: 'no' },
				{ field: 'sheetGuardian1Signature', state: 'yes' },
				{ field: 'sheetGuardian2PlaceDate', state: 'yes' },
				{ field: 'sheetGuardian2Signature', state: 'no' }
			]);
		}
	);

	test(
		'is not cut where the marks do not tell how the page lies',
		{ timeout: 30_000 },
		async () => {
			const { bytes, areas } = await guardianSheetPage({ guardians: 2, signed: [] });
			const picture = simulatePhoto({ picture: await renderPdfPage({ bytes, dpi: 150 }) });
			expect(cutPage({ picture, areas, located: locateMarkers(picture).slice(0, 2) })).toBeNull();
		}
	);
});

describe('marks looked for where a preview saw them', () => {
	test('are found as in the whole picture', { timeout: 30_000 }, async () => {
		const { bytes } = await guardianSheetPage({ guardians: 2, signed: [] });
		const picture = simulatePhoto({
			picture: await renderPdfPage({ bytes, dpi: 150 }),
			tilt: 0.04,
			noise: 15
		});
		const whole = locateMarkers(picture);
		expect(whole).toHaveLength(4);
		// seen a moment earlier, a little elsewhere
		const shift = picture.width * 0.03;
		const expected = whole.map(({ corner, corners }) => {
			const { x, y } = centerOf(corners);
			return { corner, at: { x: x + shift, y: y - shift } };
		});
		const near = locateMarkersNear({ picture, expected });
		expect(near.map(({ corner }) => corner)).toEqual([0, 1, 2, 3]);
		for (const [index, { corners }] of near.entries()) {
			const at = centerOf(corners);
			const known = centerOf(whole[index].corners);
			expect(Math.hypot(at.x - known.x, at.y - known.y)).toBeLessThan(1);
		}
	});

	test('are missing where the preview was wrong', { timeout: 30_000 }, async () => {
		const { bytes } = await guardianSheetPage({ guardians: 2, signed: [] });
		const picture = simulatePhoto({ picture: await renderPdfPage({ bytes, dpi: 150 }) });
		const middle = { x: picture.width / 2, y: picture.height / 2 };
		expect(locateMarkersNear({ picture, expected: [{ corner: 0, at: middle }] })).toEqual([]);
	});
});

// A blank page is not searched for a code (`readScanPage`): what a guardian sheet carries besides its
// text, its marks and lines alone, must never look blank, however faintly it is scanned.
test(
	'a sheet with nothing but its marks and lines is no blank page',
	{ timeout: 30_000 },
	async () => {
		const pdf = await PDFDocument.create();
		const page = pdf.addPage([SHEET_PAGE.width * POINTS_PER_MM, SHEET_PAGE.height * POINTS_PER_MM]);
		drawGuardianSheetLines({ page, guardianCount: 2, top: TEST_BLOCK_TOP });
		const bytes = await pdf.save();
		for (const [name, { scan }] of Object.entries(SCANS)) {
			expect(isBlank(scan(await renderPdfPage({ bytes, dpi: 100 }))), name).toBe(false);
		}
		const empty = await PDFDocument.create();
		empty.addPage([595.28, 841.89]);
		expect(
			isBlank(
				simulateScan({ picture: await renderPdfPage({ bytes: await empty.save(), dpi: 100 }) })
			)
		).toBe(true);
	}
);
