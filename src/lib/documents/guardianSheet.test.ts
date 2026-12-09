import { describe, expect, it } from 'vitest';
import type { FieldReading } from '#lib/paperScan/readPaper';
import {
	guardianLines,
	guardianPartComplete,
	guardianReadingsOf,
	scanReadingsToWrite,
	SHEET_MARGIN,
	SHEET_MARKERS,
	SHEET_PAGE,
	sheetAreas,
	sheetCodeSquare,
	sheetDocumentAt,
	sheetDocumentPlace,
	sheetFieldsOf,
	sheetReadingsOf,
	SIGNATURE_BLOCK,
	SIGNATURE_FRAME_HEIGHT,
	SIGNATURE_FRAME_TOP,
	SIGNATURE_TOP,
	signaturePlacementsOf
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

	it('has one column for one guardian, the first of two', () => {
		expect(sheetAreas(1).areas).toEqual(sheetAreas(2).areas.slice(0, 2));
		expect(sheetFieldsOf(1)).toEqual(['sheetGuardian1PlaceDate', 'sheetGuardian1Signature']);
	});

	it('keeps the lines inside the frame, below the names and the code, which may grow', () => {
		const code = sheetCodeSquare();
		// a code that needs more room grows around its centre, by a few millimetres
		const grown = code.y + code.side + 3;
		for (const area of sheetAreas(2).areas) {
			const { nameY, nameOffset, nameHeight } = SIGNATURE_BLOCK;
			expect(area.y).toBeGreaterThan(SIGNATURE_TOP + nameY + nameOffset + nameHeight);
			expect(area.y).toBeGreaterThan(grown);
			expect(area.y + area.height).toBeLessThan(SIGNATURE_TOP + SIGNATURE_BLOCK.height);
			expect(area.x + area.width).toBeLessThanOrEqual(code.x + code.side);
			expect(area.x).toBeGreaterThanOrEqual(SHEET_MARGIN.x + SIGNATURE_BLOCK.inset);
			expect(area.x + area.width).toBeLessThanOrEqual(
				SHEET_PAGE.width - SHEET_MARGIN.x - SIGNATURE_BLOCK.inset
			);
		}
	});

	it('puts the block at the foot of the page, its frame clear of the marks', () => {
		expect(SIGNATURE_FRAME_TOP + SIGNATURE_FRAME_HEIGHT).toBe(
			SHEET_PAGE.height - SHEET_MARGIN.bottom
		);
		const lowestMark = Math.max(...SHEET_MARKERS.map(({ y }) => y));
		expect(SIGNATURE_FRAME_TOP + SIGNATURE_FRAME_HEIGHT).toBeLessThan(lowestMark - 5);
	});
});

describe('sheetReadingsOf', () => {
	it('leaves out the blank second column of a sheet for one guardian', () => {
		const readings: FieldReading[] = [
			{ field: 'sheetGuardian1Signature', state: 'yes' },
			{ field: 'sheetGuardian2Signature', state: 'unclear' }
		];
		expect(sheetReadingsOf({ readings, count: 1 })).toEqual([readings[0]]);
		expect(sheetReadingsOf({ readings, count: 2 })).toEqual(readings);
	});
});

describe('sheet document places', () => {
	it('names a document by its place among the ids, whatever order they come in', () => {
		const documentIds = ['media', 'contract', 'terms'];
		expect(sheetDocumentPlace({ documentIds, documentId: 'media' })).toBe(1);
		expect(sheetDocumentAt({ documentIds: documentIds.toReversed(), place: 1 })).toBe('media');
		expect(sheetDocumentAt({ documentIds, place: 3 })).toBeUndefined();
	});
});

describe('signaturePlacementsOf', () => {
	it('takes one block per document, in order', () => {
		expect(
			signaturePlacementsOf({
				reported: [
					{ document: 1, page: 3, y: SIGNATURE_TOP },
					{ document: 0, page: 1, y: SIGNATURE_TOP + 0.05 }
				],
				documentCount: 2
			})
		).toEqual([
			{ document: 0, page: 1, y: SIGNATURE_TOP + 0.05 },
			{ document: 1, page: 3, y: SIGNATURE_TOP }
		]);
	});

	it('refuses a missing block, two on one page or one off its place', () => {
		const one = { document: 0, page: 1, y: SIGNATURE_TOP };
		expect(signaturePlacementsOf({ reported: [one], documentCount: 2 })).toBeNull();
		expect(
			signaturePlacementsOf({
				reported: [one, { document: 1, page: 1, y: SIGNATURE_TOP }],
				documentCount: 2
			})
		).toBeNull();
		expect(
			signaturePlacementsOf({ reported: [{ ...one, y: SIGNATURE_TOP - 1 }], documentCount: 1 })
		).toBeNull();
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
