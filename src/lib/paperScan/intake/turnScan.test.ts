// @vitest-environment node
import { loadImage } from '@napi-rs/canvas';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, test } from 'vitest';
import { turnScan } from './turnScan';
import { pdfOf, read, scanned } from './turnScanCases';

describe('turning a page', () => {
	test('goes on from how a PDF says it lies', { timeout: 30_000 }, async () => {
		const { width, height } = await loadImage(
			Buffer.from(await scanned({ quarters: 1, type: 'image/jpeg' }))
		);
		const jpeg = await scanned({ quarters: 1, type: 'image/jpeg' });
		const type = 'application/pdf';
		const shownUpright = await pdfOf({ jpeg, width, height, rotate: 270 });
		expect((await read({ bytes: shownUpright, type })).upright).toBeUndefined();
		const upsideDown = await pdfOf({ jpeg, width, height, rotate: 90 });
		const { upright } = await read({ bytes: upsideDown, type });
		if (!upright) throw new Error('not turned');
		expect((await PDFDocument.load(upright)).getPage(0).getRotation().angle).toBe(270);
	});

	test('is left where no code of ours is on it', { timeout: 30_000 }, async () => {
		const type = 'image/jpeg';
		const bytes = await scanned({ quarters: 2, type });
		expect((await read({ bytes, type, text: 'https://example.org' })).upright).toBeUndefined();
	});

	test('leaves a file that cannot be turned', async () => {
		const bytes = new Uint8Array([1, 2, 3]);
		for (const type of ['application/pdf', 'image/webp'] as const) {
			expect(await turnScan({ scan: { bytes, type }, turn: 2 })).toBeUndefined();
		}
	});
});
