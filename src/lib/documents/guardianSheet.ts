import { z } from 'zod';
import type { PageAreas, PaperArea } from '#lib/paperScan/areas';
import type { PaperField } from '#lib/paperScan/fields';
import type { Point } from '#lib/paperScan/markerGeometry';
import type { FieldReading, FieldState } from '#lib/paperScan/readPaper';

/**
 * Where everything a scan reads sits on a guardian sheet (`docs/plans/digital-documents.md`,
 * "Guardian sheet"), in millimetres on A4 from the top left. Each document on the sheet ends in its
 * own signature block, kept whole on one page wherever its text ends: Typst sets the text and the
 * names and labels of the block and reports where each block's lines start (`SignaturePlacement`),
 * pdf-lib draws marks, lines and the code of that page there, and the code carries the same areas.
 */

export const SHEET_PAGE = { width: 210, height: 297 };
/** The longest guardian's name a sheet takes: it still fits its column, if smaller. */
export const GUARDIAN_NAME_MAX = 60;
/** The alignment marks' centres, clockwise from the top left (`#lib/paperScan/markers`). */
export const SHEET_MARKERS: Point[] = [
	{ x: 14, y: 14 },
	{ x: 196, y: 14 },
	{ x: 196, y: 283 },
	{ x: 14, y: 283 }
];
/** The text's margins: clear of the marks, which sit in the corners outside them. */
export const SHEET_MARGIN = { x: 22, top: 24, bottom: 24 };

/**
 * A signature block, a framed box (`inset` inside its frame), from the top left inside the frame:
 * which document is signed (`info`) with the code beside it, then each guardian's name, place/date
 * line and signature line in a column.
 */
export const SIGNATURE_BLOCK = {
	inset: 6,
	height: 89,
	/** The document, its version and when the child signed it, left of the code. */
	info: { width: 108 },
	/** The guardian's label; their name follows below it, on one line `nameHeight` high. */
	nameY: 41,
	nameOffset: 3.6,
	nameHeight: 5,
	placeDateY: 63,
	signatureY: 80,
	columns: [0, 80],
	lineWidth: 74,
	/** As large as a code naming sheet and document needs with ids of 36 characters. */
	code: { x: 116, y: 0, side: 38, minSide: 28 }
};
/** Where a block's lines and code start across the page: the text's margin and the frame's inset. */
const BLOCK_LEFT = SHEET_MARGIN.x + SIGNATURE_BLOCK.inset;

/** What a scan reads above a line: up to a millimetre above it, so the line itself is never inside. */
const WRITING_HEIGHT = 11;
const LINE_GAP = 1;

export type GuardianIndex = 0 | 1;

const FIELDS: Record<GuardianIndex, { placeDate: PaperField; signature: PaperField }> = {
	0: { placeDate: 'sheetGuardian1PlaceDate', signature: 'sheetGuardian1Signature' },
	1: { placeDate: 'sheetGuardian2PlaceDate', signature: 'sheetGuardian2Signature' }
};

/** A guardian's two lines: where the column starts, how wide, and the height of each line. */
export type GuardianLines = {
	guardianIndex: GuardianIndex;
	x: number;
	width: number;
	placeDateY: number;
	signatureY: number;
};

/** Where Typst put a document's signature block: its page (from 1) and the top of its lines part. */
export type SignaturePlacement = { document: number; page: number; y: number };

const placementSchema = z.object({
	document: z.number().int().nonnegative(),
	page: z.number().int().positive(),
	y: z.number().nonnegative()
});

/**
 * The signature blocks as Typst reported them, one per document of `documentCount` in order, each
 * whole on its page; null when they are not.
 */
export function signaturePlacementsOf({
	reported,
	documentCount
}: {
	reported: unknown;
	documentCount: number;
}): SignaturePlacement[] | null {
	const parsed = z.array(placementSchema).safeParse(reported);
	if (!parsed.success || parsed.data.length !== documentCount) return null;
	// tenths of a millimetre, as a code carries them (`encodeAreas`)
	const placements = parsed.data
		.map((placement) => ({ ...placement, y: Math.round(placement.y * 10) / 10 }))
		.toSorted((a, b) => a.document - b.document);
	const fits = placements.every(
		(placement, index) =>
			placement.document === index &&
			placement.y >= SHEET_MARGIN.top &&
			placement.y + SIGNATURE_BLOCK.height + SIGNATURE_BLOCK.inset <=
				SHEET_PAGE.height - SHEET_MARGIN.bottom
	);
	const pages = new Set(placements.map(({ page }) => page));
	return fits && pages.size === placements.length ? placements : null;
}

const guardianIndexes = (count: number): GuardianIndex[] => (count >= 2 ? [0, 1] : [0]);

/** The lines of each of `count` guardians (one or two), left to right, in a block whose lines start at `top`. */
export function guardianLines({ count, top }: { count: number; top: number }): GuardianLines[] {
	return guardianIndexes(count).map((guardianIndex) => ({
		guardianIndex,
		x: BLOCK_LEFT + SIGNATURE_BLOCK.columns[guardianIndex],
		width: SIGNATURE_BLOCK.lineWidth,
		placeDateY: top + SIGNATURE_BLOCK.placeDateY,
		signatureY: top + SIGNATURE_BLOCK.signatureY
	}));
}

/** The code's square in a block whose lines start at `top` (it grows around its centre where it needs more room). */
export function sheetCodeSquare(top: number) {
	const { code } = SIGNATURE_BLOCK;
	return { x: BLOCK_LEFT + code.x, y: top + code.y, side: code.side, minSide: code.minSide };
}

const above = ({
	x,
	width,
	y,
	field
}: {
	x: number;
	width: number;
	y: number;
	field: PaperField;
}) =>
	({
		field,
		x,
		y: y - LINE_GAP - WRITING_HEIGHT,
		width,
		height: WRITING_HEIGHT
	}) satisfies PaperArea;

/**
 * What the code of a signature page for `count` guardians, with the block's lines starting at
 * `top`, says about its page. Nothing is printed inside.
 */
export function sheetAreas({ count, top }: { count: number; top: number }): PageAreas {
	return {
		page: SHEET_PAGE,
		markers: SHEET_MARKERS,
		areas: guardianLines({ count, top }).flatMap(
			({ guardianIndex, x, width, placeDateY, signatureY }) => [
				above({ x, width, y: placeDateY, field: FIELDS[guardianIndex].placeDate }),
				above({ x, width, y: signatureY, field: FIELDS[guardianIndex].signature })
			]
		)
	};
}

/** What was read of one guardian's lines; a line not read is unclear. */
export type GuardianLineReading = {
	guardianIndex: GuardianIndex;
	signed: FieldState;
	placeDate: FieldState;
};

/** The readings of a sheet's page per guardian, for the `count` guardians it was printed for. */
export function guardianReadingsOf({
	readings,
	count
}: {
	readings: readonly FieldReading[];
	count: number;
}): GuardianLineReading[] {
	const stateOf = (field: PaperField) =>
		readings.find((reading) => reading.field === field)?.state ?? 'unclear';
	return guardianIndexes(count).map((guardianIndex) => ({
		guardianIndex,
		signed: stateOf(FIELDS[guardianIndex].signature),
		placeDate: stateOf(FIELDS[guardianIndex].placeDate)
	}));
}

/** The database's word for a reading. */
const READING_VALUES = { yes: 'YES', no: 'NO', unclear: 'UNCLEAR' } as const;

/**
 * Whether the guardians' part of a document is done: every guardian printed on the sheet signed
 * (`YES`). Unclear lines wait for a person.
 */
export function guardianPartComplete({
	guardianCount,
	readings
}: {
	guardianCount: number;
	readings: readonly { guardianIndex: number; signed: 'YES' | 'NO' | 'UNCLEAR' }[];
}) {
	return guardianIndexes(guardianCount).every((index) =>
		readings.some((reading) => reading.guardianIndex === index && reading.signed === 'YES')
	);
}

/**
 * The readings a scan writes, per document and guardian line: a person's word (`MANUAL`) stays,
 * and a signature read before is not taken back by a worse scan.
 */
export function scanReadingsToWrite({
	documentIds,
	lines,
	known
}: {
	documentIds: readonly string[];
	lines: readonly GuardianLineReading[];
	known: readonly { documentId: string; guardianIndex: number; signed: string; source: string }[];
}) {
	return documentIds.flatMap((documentId) =>
		lines.flatMap((line) => {
			const before = known.find(
				(row) => row.documentId === documentId && row.guardianIndex === line.guardianIndex
			);
			const signed = READING_VALUES[line.signed];
			if (before?.source === 'MANUAL') return [];
			if (before?.signed === 'YES' && signed !== 'YES') return [];
			return [
				{
					documentId,
					guardianIndex: line.guardianIndex,
					signed,
					placeDate: READING_VALUES[line.placeDate]
				}
			];
		})
	);
}

/**
 * The documents a scanned signature page answers for: the one its code names, if it is on the sheet;
 * every document of the sheet for a page printed before each document had its own (no `documentId`).
 */
export function sheetPageDocuments({
	onSheet,
	documentId
}: {
	onSheet: readonly string[];
	documentId: string | undefined;
}): string[] {
	if (documentId === undefined) return [...onSheet];
	return onSheet.filter((id) => id === documentId);
}
