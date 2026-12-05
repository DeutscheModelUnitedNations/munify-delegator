// @vitest-environment node
import { describe, expect, test } from 'vitest';
import type { PaperField } from '../fields';
import { readPaper } from '../readPaper';
import { renderPdfPage, simulatePhoto, type Pixels } from '../scanSimulation';
import { guardianSheetPage } from './cases';

const ALL_SIGNED: PaperField[] = [
	'sheetGuardian1PlaceDate',
	'sheetGuardian1Signature',
	'sheetGuardian2PlaceDate',
	'sheetGuardian2Signature'
];

describe('a picture too poor to tell', () => {
	test.each([
		{ name: 'out of focus', scan: (picture: Pixels) => simulatePhoto({ picture, blur: 2 }) },
		{ name: 'very noisy', scan: (picture: Pixels) => simulatePhoto({ picture, noise: 140 }) }
	])('$name never says a field is empty', { timeout: 30_000 }, async ({ scan }) => {
		const { bytes, areas } = await guardianSheetPage({ guardians: 2, signed: ALL_SIGNED });
		const readings = readPaper({ picture: scan(await renderPdfPage({ bytes, dpi: 100 })), areas });
		expect(readings?.map(({ state }) => state) ?? []).not.toContain('no');
	});

	test.each([
		{ covered: 0, signed: ALL_SIGNED },
		{ covered: 0, signed: ['sheetGuardian1Signature'] },
		{ covered: 0, signed: [] },
		{ covered: 1, signed: [] },
		{ covered: 3, signed: [] }
	] satisfies { covered: number; signed: PaperField[] }[])(
		'in every way at once is never read wrong (corner $covered covered, $signed.length signed)',
		{ timeout: 30_000 },
		async ({ covered, signed }) => {
			const { bytes, areas } = await guardianSheetPage({ guardians: 2, signed });
			const picture = simulatePhoto({
				picture: await renderPdfPage({ bytes, dpi: 150 }),
				tilt: 0.05,
				shadow: 0.6,
				blur: 1,
				noise: 15,
				covered: [covered]
			});
			const readings = readPaper({ picture, areas });
			expect(readings).toHaveLength(4);
			for (const { field, state } of readings ?? []) {
				const right = signed.some((one) => one === field) ? 'yes' : 'no';
				expect([right, 'unclear'], field).toContain(state);
			}
		}
	);

	test('with two corners covered is not read at all', { timeout: 30_000 }, async () => {
		const { bytes, areas } = await guardianSheetPage({ guardians: 2, signed: [] });
		const picture = await renderPdfPage({ bytes, dpi: 100 });
		expect(readPaper({ picture: simulatePhoto({ picture, covered: [0, 2] }), areas })).toBeNull();
	});
});
