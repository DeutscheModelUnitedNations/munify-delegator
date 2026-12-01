// @vitest-environment node
import { describe, expect, test } from 'vitest';
import type { PaperField } from '../fields';
import { readPaper } from '../readPaper';
import { renderPdfPage, simulatePhoto, type Pixels } from '../scanSimulation';
import { filledPage } from './cases';

describe('a picture too poor to tell', () => {
	test.each([
		{ name: 'out of focus', scan: (picture: Pixels) => simulatePhoto({ picture, blur: 2 }) },
		{ name: 'very noisy', scan: (picture: Pixels) => simulatePhoto({ picture, noise: 140 }) }
	])('$name never says a field is empty', { timeout: 30_000 }, async ({ scan }) => {
		const { bytes, areas } = await filledPage({
			document: 'contract',
			page: 0,
			filled: ['termsAccepted', 'termsPlaceDate', 'termsSignature']
		});
		const readings = readPaper({ picture: scan(await renderPdfPage({ bytes, dpi: 100 })), areas });
		expect(readings?.map(({ state }) => state) ?? []).not.toContain('no');
	});

	test.each([
		{ covered: 0, ticked: ['mediaInternal', 'mediaPress', 'mediaSocial', 'mediaAdvertising'] },
		{ covered: 0, ticked: [] },
		{ covered: 1, ticked: [] },
		{ covered: 3, ticked: [] }
	] satisfies { covered: number; ticked: PaperField[] }[])(
		'in every way at once is never read wrong (corner $covered covered, $ticked.length ticked)',
		{ timeout: 30_000 },
		async ({ covered, ticked }) => {
			const { bytes, areas } = await filledPage({
				document: 'mediaConsent',
				page: 1,
				filled: ticked
			});
			const picture = simulatePhoto({
				picture: await renderPdfPage({ bytes, dpi: 150 }),
				tilt: 0.05,
				shadow: 0.6,
				blur: 1,
				noise: 15,
				covered: [covered]
			});
			const readings = readPaper({ picture, areas });
			expect(readings).toHaveLength(8);
			for (const { field, state } of readings ?? []) {
				const right = ticked.some((tick) => tick === field) ? 'yes' : 'no';
				expect([right, 'unclear'], field).toContain(state);
			}
		}
	);

	test('with two corners covered is not read at all', { timeout: 30_000 }, async () => {
		const { bytes, areas } = await filledPage({ document: 'contract', page: 0, filled: [] });
		const picture = await renderPdfPage({ bytes, dpi: 100 });
		expect(readPaper({ picture: simulatePhoto({ picture, covered: [0, 2] }), areas })).toBeNull();
	});
});
