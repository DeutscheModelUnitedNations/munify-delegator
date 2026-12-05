// @vitest-environment node
import { expect, test } from 'vitest';
import { renderPdfPage } from '#lib/paperScan/scanSimulation';
import { paperPlans, scannedLetter } from './postalScans';

test('the kept pages come from every source, a photo among them', () => {
	const everywhere = [...paperPlans('PREPARATION'), ...paperPlans('ACTIVE')];
	expect(new Set(everywhere.map(({ plan }) => plan.source))).toEqual(
		new Set(['UPLOAD', 'FOLDER', 'WEBDAV'])
	);
	expect(everywhere.some(({ plan }) => plan.pages.includes('photo'))).toBe(true);
});

test('a scanned letter is a one-page A4 PDF, or a JPEG when uploaded', async () => {
	const pdf = await scannedLetter({ angle: 1.2, asPicture: false });
	expect(pdf.mimeType).toBe('application/pdf');
	const picture = await renderPdfPage({ bytes: pdf.bytes, dpi: 72 });
	expect(picture.width).toBe(595);
	expect(picture.height).toBe(842);

	const jpeg = await scannedLetter({ angle: 0, asPicture: true });
	expect(jpeg.mimeType).toBe('image/jpeg');
	expect([...jpeg.bytes.slice(0, 2)]).toEqual([0xff, 0xd8]);
}, 60_000);
