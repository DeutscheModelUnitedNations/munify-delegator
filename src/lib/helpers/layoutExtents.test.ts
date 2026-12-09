import { describe, expect, test } from 'vitest';
import { defaultLayout } from './documentLayout';
import { breaksReading, layoutExtents, layoutOverlaps } from './layoutExtents';

const A4 = { width: 595.28, height: 841.89 };
/** Sample lines, as the editor shows them. */
const SAMPLES: Record<string, string[]> = {
	name: ['Antonio Guterres'],
	qr: ['Echtheit prüfen'],
	sessions: ['Eröffnung', 'Abschluss']
};
const lines = (id: string) => SAMPLES[id] ?? [];
const certificate = defaultLayout('certificate');
const extentsOf = (layout: typeof certificate, sample = lines) =>
	layoutExtents({ document: 'certificate', layout, page: A4, lines: sample });

describe('layoutExtents', () => {
	test("measures a text by its characters, Space Mono's, centred where it is placed", () => {
		const name = extentsOf(certificate).find(({ id }) => id === 'name');
		const [rect] = name?.rects ?? [];
		// 16 characters, 0.6 em each, at 18 points
		expect(rect.width).toBeCloseTo((16 * 0.6 * 18) / A4.width);
		expect(rect.x + rect.width / 2).toBeCloseTo(certificate.name.x);
		expect(rect.y).toBeLessThan(certificate.name.y);
	});

	test("counts the code's caption, above it, with the code", () => {
		const code = extentsOf(certificate).find(({ shape }) => shape === 'square');
		const [square, caption] = code?.rects ?? [];
		expect(square.x).toBeLessThan(certificate.qr.x);
		expect(caption.y + caption.height).toBeLessThan(certificate.qr.y);
		expect(caption.x + caption.width / 2).toBeCloseTo(certificate.qr.x + certificate.qr.size / 2);
	});
});

describe('layoutOverlaps', () => {
	test('finds nothing in the defaults', () => {
		expect(layoutOverlaps(extentsOf(certificate))).toEqual([]);
	});

	test('a certificate without check-in sessions has no list for the code to cover', () => {
		const moved = {
			...certificate,
			qr: { ...certificate.qr, x: certificate.sessions.x, y: certificate.sessions.y }
		};
		const overlapping = (sessions: string[]) =>
			layoutOverlaps(extentsOf(moved, (id) => (id === 'sessions' ? sessions : lines(id)))).map(
				({ a, b }) => `${a.id} × ${b.id}`
			);
		expect(overlapping(['Eröffnung'])).toEqual(['sessions × qr']);
		expect(overlapping([])).toEqual([]);
	});

	test('a code over a text breaks reading, a text over the list only looks bad', () => {
		const onName = {
			...certificate,
			qr: { ...certificate.qr, x: certificate.name.x - 0.05, y: certificate.name.y - 0.02 }
		};
		const code = layoutOverlaps(extentsOf(onName)).find(({ a, b }) =>
			[a.id, b.id].includes('name')
		);
		expect(code && breaksReading(code)).toBe(true);

		const onList = {
			...certificate,
			name: {
				...certificate.name,
				x: certificate.sessions.x + 0.1,
				y: certificate.sessions.y + 0.02
			}
		};
		const text = layoutOverlaps(extentsOf(onList)).find(({ a, b }) =>
			[a.id, b.id].includes('sessions')
		);
		expect(text && breaksReading(text)).toBe(false);
	});
});
