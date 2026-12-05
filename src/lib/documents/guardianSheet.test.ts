import { describe, expect, it } from 'vitest';
import { decodeAreas, encodeAreas } from '#lib/paperScan/areas';
import {
	guardianLines,
	guardianPartComplete,
	guardianReadingsOf,
	scanReadingsToWrite,
	SHEET_BODY_BOTTOM,
	SHEET_CODE,
	sheetAreas
} from './guardianSheet';

describe('sheetAreas', () => {
	it('reads above each line, never on it, for both guardians', () => {
		const { areas } = sheetAreas(2);
		expect(areas.map((area) => area.field)).toEqual([
			'sheetGuardian1PlaceDate',
			'sheetGuardian1Signature',
			'sheetGuardian2PlaceDate',
			'sheetGuardian2Signature'
		]);
		const [first] = guardianLines(2);
		const signature = areas[1];
		expect(signature.y + signature.height).toBeLessThan(first.signatureY);
		expect(signature.y).toBeGreaterThan(first.placeDateY);
	});

	it('has one column for one guardian', () => {
		expect(sheetAreas(1).areas).toHaveLength(2);
	});

	it('keeps the lines between the body and the code', () => {
		for (const area of sheetAreas(2).areas) {
			expect(area.y).toBeGreaterThan(SHEET_BODY_BOTTOM);
			expect(area.y + area.height).toBeLessThan(SHEET_CODE.y);
		}
	});

	it('survives the code as it is printed', () => {
		const page = sheetAreas(2);
		expect(decodeAreas(encodeAreas(page))).toEqual(page);
	});
});

describe('guardianReadingsOf', () => {
	it('takes each guardian’s lines, unclear where nothing was read', () => {
		expect(
			guardianReadingsOf({
				count: 2,
				readings: [
					{ field: 'sheetGuardian1Signature', state: 'yes' },
					{ field: 'sheetGuardian1PlaceDate', state: 'yes' },
					{ field: 'sheetGuardian2Signature', state: 'no' }
				]
			})
		).toEqual([
			{ guardianIndex: 0, signed: 'yes', placeDate: 'yes' },
			{ guardianIndex: 1, signed: 'no', placeDate: 'unclear' }
		]);
	});
});

describe('guardianPartComplete', () => {
	it('needs every printed guardian to have signed', () => {
		const one = { guardianIndex: 0, signed: 'YES' as const };
		expect(guardianPartComplete({ guardianCount: 1, readings: [one] })).toBe(true);
		expect(guardianPartComplete({ guardianCount: 2, readings: [one] })).toBe(false);
		expect(
			guardianPartComplete({
				guardianCount: 2,
				readings: [one, { guardianIndex: 1, signed: 'UNCLEAR' }]
			})
		).toBe(false);
	});
});

describe('scanReadingsToWrite', () => {
	const lines = [
		{ guardianIndex: 0 as const, signed: 'no' as const, placeDate: 'yes' as const },
		{ guardianIndex: 1 as const, signed: 'yes' as const, placeDate: 'unclear' as const }
	];

	it('writes every line of every document without earlier readings', () => {
		expect(scanReadingsToWrite({ documentIds: ['d'], lines, known: [] })).toEqual([
			{ documentId: 'd', guardianIndex: 0, signed: 'NO', placeDate: 'YES' },
			{ documentId: 'd', guardianIndex: 1, signed: 'YES', placeDate: 'UNCLEAR' }
		]);
	});

	it("keeps a person's word and a signature read before", () => {
		const known = [
			{ documentId: 'd', guardianIndex: 0, signed: 'YES', source: 'SCAN' },
			{ documentId: 'd', guardianIndex: 1, signed: 'NO', source: 'MANUAL' }
		];
		expect(scanReadingsToWrite({ documentIds: ['d'], lines, known })).toEqual([]);
	});
});
