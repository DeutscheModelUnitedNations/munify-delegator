import { createCanvas, ImageData, loadImage, type Canvas } from '@napi-rs/canvas';
import { degrees, PDFDocument } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, test } from 'vitest';
import { SHEET_PAGE } from '#lib/documents/guardianSheet';
import { drawGuardianSheetLines } from '#lib/documents/guardianSheetDraw';
import { POINTS_PER_MM } from '#lib/helpers/documentLayout';
import { signClaims } from '#lib/signedCode/signedCode';
import { renderPdfPage, simulateScan, TEST_BLOCK_TOP } from '../scanSimulation';
import { readScanPage, type ScanPlatform } from './pages';
import type { ScanFileType } from './scanFile';

// A page scanned whichever way round is kept upright: read (with the app's own reading, the code aside,
// which is found whichever way it lies), turned, and then read as upright. The tests are spread over
// files (`turnScan*.test.ts`), as a file is what the test runner runs in parallel.

const pair = await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify']);
/** The code of a page without fields, which has marks all the same. */
const code = await signClaims({
	claims: { kind: 'print', userId: 'ada', conferenceId: 'mun', issuedAt: 1 },
	kid: 1,
	sign: async (bytes) => new Uint8Array(await crypto.subtle.sign('Ed25519', pair.privateKey, bytes))
});

const platform = (text: string): ScanPlatform<Canvas> => ({
	openPdf: (data) => pdfjs.getDocument({ data }),
	async openImage({ bytes }) {
		const image = await loadImage(Buffer.from(bytes));
		return {
			width: image.width,
			height: image.height,
			drawOn: (canvas) =>
				canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height),
			close: () => undefined
		};
	},
	createCanvas: ({ width, height }) => createCanvas(width, height),
	releaseCanvas: () => undefined,
	// TYPE-SAFETY-EXCEPTION: pdf.js renders into any canvas with a 2D context; it is typed for the
	// browser's, and Node's (@napi-rs/canvas) is the one it uses there.
	forPdf: (canvas) => canvas as unknown as HTMLCanvasElement,
	pictureOf: (canvas) => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height),
	readCodes: async () => [{ rawValue: text, format: 'qr_code' }]
});

export const read = ({
	bytes,
	type,
	text = code
}: {
	bytes: Uint8Array<ArrayBuffer>;
	type: ScanFileType;
	text?: string;
}) => readScanPage({ scan: { bytes, type }, platform: platform(text) });

/** A guardian sheet's marks and lines, laid in by so many quarter turns, as a scanner's file of it. */
export async function scanned({ quarters, type }: { quarters: number; type: ScanFileType }) {
	const pdf = await PDFDocument.create();
	const page = pdf.addPage([SHEET_PAGE.width * POINTS_PER_MM, SHEET_PAGE.height * POINTS_PER_MM]);
	drawGuardianSheetLines({ page, guardianCount: 2, top: TEST_BLOCK_TOP });
	const picture = simulateScan({
		picture: await renderPdfPage({ bytes: await pdf.save(), dpi: 100 }),
		quarters,
		angle: 1,
		noise: 10
	});
	const { width, height } = picture;
	const canvas = createCanvas(width, height);
	canvas
		.getContext('2d')
		.putImageData(new ImageData(new Uint8ClampedArray(picture.data), width, height), 0, 0);
	if (type === 'image/png') return new Uint8Array(canvas.toBuffer('image/png'));
	const jpeg = new Uint8Array(canvas.toBuffer('image/jpeg', 90));
	if (type === 'image/jpeg') return jpeg;
	return pdfOf({ jpeg, width, height });
}

export async function pdfOf({
	jpeg,
	width,
	height,
	rotate = 0
}: {
	jpeg: Uint8Array;
	width: number;
	height: number;
	rotate?: number;
}) {
	const pdf = await PDFDocument.create();
	const page = pdf.addPage([width * 0.72, height * 0.72]);
	page.drawImage(await pdf.embedJpg(jpeg), { x: 0, y: 0, ...page.getSize() });
	page.setRotation(degrees(rotate));
	return new Uint8Array(await pdf.save());
}

/** A page of `type`, lying upright or turned by one to three quarters, as a scanner's file. */
export function describeTurnedPage(type: ScanFileType) {
	describe(`a page as ${type}`, () => {
		test('lying upright stays the file it is', { timeout: 30_000 }, async () => {
			expect(
				(await read({ bytes: await scanned({ quarters: 0, type }), type })).upright
			).toBeUndefined();
		});

		test.each([1, 2, 3])(
			'turned by %i quarters is kept upright',
			{ timeout: 30_000 },
			async (quarters) => {
				const { upright } = await read({ bytes: await scanned({ quarters, type }), type });
				if (!upright) throw new Error('not turned');
				// browsers go by a PNG's Exif, Node's canvas does not (`turnPicture.test.ts` looks at it)
				if (type !== 'image/png')
					expect((await read({ bytes: upright, type })).upright).toBeUndefined();
			}
		);
	});
}
