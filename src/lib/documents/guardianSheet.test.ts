import { describe, expect, it } from 'vitest';
import { decodeAreas, encodeAreas } from '#lib/paperScan/areas';
import {
	guardianLines,
	guardianPartComplete,
	guardianReadingsOf,
	scanReadingsToWrite,
	SHEET_MARGIN,
	SHEET_PAGE,
	sheetAreas,
	sheetCodeSquare,
	sheetPageDocuments,
	SIGNATURE_BLOCK,
	signaturePlacementsOf
} from './guardianSheet';

describe('sheetAreas', () => {
	it('reads above each line, never on it, for both guardians', () => {
		const { areas } = sheetAreas({ count: 2, top: 120 });
		expect(areas.map((area) => area.field)).toEqual([
			'sheetGuardian1PlaceDate',
			'sheetGuardian1Signature',
			'sheetGuardian2PlaceDate',
			'sheetGuardian2Signature'
		]);
		const [first] = guardianLines({ count: 2, top: 120 });
		const signature = areas[1];
		expect(signature.y + signature.height).toBeLessThan(first.signatureY);
		expect(signature.y).toBeGreaterThan(first.placeDateY);
	});

	it('has one column for one guardian', () => {
		expect(sheetAreas({ count: 1, top: 120 }).areas).toHaveLength(2);
	});

	it('keeps the lines inside the frame, below the names and the code, which may grow', () => {
		const top = 120;
		const code = sheetCodeSquare(top);
		// a code that needs more room grows around its centre, by a few millimetres
		const grown = code.y + code.side + 3;
		for (const area of sheetAreas({ count: 2, top }).areas) {
			const { nameY, nameOffset, nameHeight } = SIGNATURE_BLOCK;
			expect(area.y).toBeGreaterThan(top + nameY + nameOffset + nameHeight);
			expect(area.y).toBeGreaterThan(grown);
			expect(area.y + area.height).toBeLessThan(top + SIGNATURE_BLOCK.height);
			expect(area.x + area.width).toBeLessThanOrEqual(code.x + code.side);
			expect(area.x).toBeGreaterThanOrEqual(SHEET_MARGIN.x + SIGNATURE_BLOCK.inset);
			expect(area.x + area.width).toBeLessThanOrEqual(
				SHEET_PAGE.width - SHEET_MARGIN.x - SIGNATURE_BLOCK.inset
			);
		}
	});

	it('survives the code as it is printed', () => {
		const page = sheetAreas({ count: 2, top: 120.3 });
		expect(decodeAreas(encodeAreas(page))).toEqual(page);
	});
});

describe('signaturePlacementsOf', () => {
	it('takes one block per document, in order, at tenths of a millimetre', () => {
		expect(
			signaturePlacementsOf({
				reported: [
					{ document: 1, page: 3, y: 60.04 },
					{ document: 0, page: 1, y: 150.26307 }
				],
				documentCount: 2
			})
		).toEqual([
			{ document: 0, page: 1, y: 150.3 },
			{ document: 1, page: 3, y: 60 }
		]);
	});

	it('refuses a missing block, two on one page or one running into the marks', () => {
		const one = { document: 0, page: 1, y: 100 };
		expect(signaturePlacementsOf({ reported: [one], documentCount: 2 })).toBeNull();
		expect(
			signaturePlacementsOf({
				reported: [one, { document: 1, page: 1, y: 150 }],
				documentCount: 2
			})
		).toBeNull();
		expect(signaturePlacementsOf({ reported: [{ ...one, y: 190 }], documentCount: 1 })).toBeNull();
		expect(signaturePlacementsOf({ reported: 'nonsense', documentCount: 1 })).toBeNull();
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

describe('sheetPageDocuments', () => {
	it('answers for the document the page names, if it is on the sheet', () => {
		expect(sheetPageDocuments({ onSheet: ['a', 'b'], documentId: 'b' })).toEqual(['b']);
		expect(sheetPageDocuments({ onSheet: ['a', 'b'], documentId: 'c' })).toEqual([]);
	});

	it('answers for every document on a page printed before documents had their own', () => {
		expect(sheetPageDocuments({ onSheet: ['a', 'b'], documentId: undefined })).toEqual(['a', 'b']);
	});
});
