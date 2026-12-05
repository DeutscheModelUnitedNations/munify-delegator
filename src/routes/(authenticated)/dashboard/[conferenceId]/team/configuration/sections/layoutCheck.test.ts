import { describe, expect, test } from 'vitest';
import { defaultLayout } from '#lib/helpers/documentLayout';
import { checkLayout } from './layoutCheck';

const PER_MM = 4;
const A4 = { width: 595.28, height: 841.89 };
const certificate = defaultLayout('certificate');
const lines = (id: string) =>
	id === 'name' ? ['Antonio Guterres'] : id === 'qr' ? ['Echtheit prüfen'] : ['Eröffnung'];

/** A blank template page `PER_MM` pixels to the millimetre, printed black in `print` (millimetres). */
function templatePage(print?: { x: number; y: number; w: number; h: number }) {
	const width = Math.round(210 * PER_MM);
	const height = Math.round(297 * PER_MM);
	const data = new Uint8ClampedArray(width * height * 4).fill(255);
	if (print) {
		for (let py = Math.round(print.y * PER_MM); py < Math.round((print.y + print.h) * PER_MM); py++)
			for (
				let px = Math.round(print.x * PER_MM);
				px < Math.round((print.x + print.w) * PER_MM);
				px++
			)
				data.fill(0, (py * width + px) * 4, (py * width + px) * 4 + 3);
	}
	return { ...A4, perMm: PER_MM, picture: { width, height, data } };
}

describe('checkLayout', () => {
	test('finds nothing in the default certificate on a blank template', () => {
		expect(
			checkLayout({
				document: 'certificate',
				layout: certificate,
				pictures: [templatePage()],
				lines
			})
		).toEqual([]);
	});

	test('a code over the list breaks reading', () => {
		const layout = {
			...certificate,
			qr: { ...certificate.qr, x: certificate.sessions.x, y: certificate.sessions.y }
		};
		expect(checkLayout({ document: 'certificate', layout, pictures: [], lines })).toEqual([
			{ kind: 'overlap', ids: ['sessions', 'qr'], breaks: true }
		]);
	});

	test("the code over the template's print breaks reading, a text there only reads badly", () => {
		// the template prints a block where the code sits by default, then where the name does
		const { qr, name } = certificate;
		const underCode = templatePage({ x: qr.x * 210 + 5, y: qr.y * 297 + 5, w: 10, h: 10 });
		expect(
			checkLayout({ document: 'certificate', layout: certificate, pictures: [underCode], lines })
		).toEqual([{ kind: 'onPrint', ids: ['qr'], breaks: true }]);
		const underName = templatePage({ x: name.x * 210 - 10, y: name.y * 297 - 4, w: 20, h: 3 });
		expect(
			checkLayout({ document: 'certificate', layout: certificate, pictures: [underName], lines })
		).toEqual([{ kind: 'onPrint', ids: ['name'], breaks: false }]);
	});
});
