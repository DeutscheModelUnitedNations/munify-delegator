import { z } from 'zod';
import type { PageAreas, PaperArea } from '#lib/paperScan/areas';
import type { PaperField } from '#lib/paperScan/fields';
import type { Point } from '#lib/paperScan/markerGeometry';
import type { FieldReading, FieldState } from '#lib/paperScan/readPaper';

/**
 * Where everything a scan reads sits on a guardian sheet (`docs/plans/digital-documents.md`,
 * "Guardian sheet"), in millimetres on A4 from the top left. Each document on the sheet ends in its
 * own signature block, always at the same place: at the foot of the page its text ends on (or of the
 * next, where the text leaves no room). Typst sets the text and the names and labels of the block
 * and reports where each block's lines start (`SignaturePlacement`, checked to be `SIGNATURE_TOP`),
 * pdf-lib draws marks, lines and the code of that page there. So the areas a scan reads are the
 * same on every signature page (`sheetAreas`), and the code only names the page.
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
/** The block's frame, top to bottom, ending on the bottom margin of its page. */
export const SIGNATURE_FRAME_HEIGHT = SIGNATURE_BLOCK.height + 2 * SIGNATURE_BLOCK.inset;
/** Where every signature block's frame starts: its foot on the bottom margin. */
export const SIGNATURE_FRAME_TOP = SHEET_PAGE.height - SHEET_MARGIN.bottom - SIGNATURE_FRAME_HEIGHT;
/** Where every signature block's lines part starts, the top all its positions are measured from. */
export const SIGNATURE_TOP = SIGNATURE_FRAME_TOP + SIGNATURE_BLOCK.inset;
/** How far Typst may report a block from `SIGNATURE_TOP` (rounding), in millimetres. */
const PLACEMENT_TOLERANCE = 0.2;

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
 * on a page of its own at `SIGNATURE_TOP`; null when they are not.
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
	const placements = parsed.data.toSorted((a, b) => a.document - b.document);
	const fits = placements.every(
		(placement, index) =>
			placement.document === index && Math.abs(placement.y - SIGNATURE_TOP) <= PLACEMENT_TOLERANCE
	);
	const pages = new Set(placements.map(({ page }) => page));
	return fits && pages.size === placements.length ? placements : null;
}

const guardianIndexes = (count: number): GuardianIndex[] => (count >= 2 ? [0, 1] : [0]);

/**
 * The lines of each of `count` guardians (one or two), left to right. With one guardian the second
 * column stays empty.
 */
export function guardianLines(count: number): GuardianLines[] {
	return guardianIndexes(count).map((guardianIndex) => ({
		guardianIndex,
		x: BLOCK_LEFT + SIGNATURE_BLOCK.columns[guardianIndex],
		width: SIGNATURE_BLOCK.lineWidth,
		placeDateY: SIGNATURE_TOP + SIGNATURE_BLOCK.placeDateY,
		signatureY: SIGNATURE_TOP + SIGNATURE_BLOCK.signatureY
	}));
}

/** The code's square on a signature page (it grows around its centre where it needs more room). */
export function sheetCodeSquare() {
	const { code } = SIGNATURE_BLOCK;
	return {
		x: BLOCK_LEFT + code.x,
		y: SIGNATURE_TOP + code.y,
		side: code.side,
		minSide: code.minSide
	};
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
 * Where a scan reads a signature page for `count` guardians: the same on every such page. Nothing
 * is printed inside. Read with two, as the reader does before it knows the sheet; the second
 * column of a sheet for one guardian is then blank paper, and its readings are left out
 * (`sheetFieldsOf`).
 */
export function sheetAreas(count: number): PageAreas {
	return {
		page: SHEET_PAGE,
		markers: SHEET_MARKERS,
		areas: guardianLines(count).flatMap(({ guardianIndex, x, width, placeDateY, signatureY }) => [
			above({ x, width, y: placeDateY, field: FIELDS[guardianIndex].placeDate }),
			above({ x, width, y: signatureY, field: FIELDS[guardianIndex].signature })
		])
	};
}

/** The fields a signature page for `count` guardians has. */
export const sheetFieldsOf = (count: number): PaperField[] =>
	sheetAreas(count).areas.map(({ field }) => field);

/**
 * A guardian sheet's signature page as the server knows it from the page's code (`findSheetPage`):
 * whose sheet, in which conference, for how many guardians, and which document is signed on it.
 */
export type SheetPage = {
	userId: string;
	conferenceId: string;
	sheetId: string;
	documentId: string;
	guardianCount: number;
};

/**
 * The places a page's code names a sheet's documents by: ordered by id, which never changes, unlike
 * the order they are printed in.
 */
const byId = (documentIds: readonly string[]) => documentIds.toSorted();

/** The place of `documentId` among a sheet's documents, as the code of its page names it. */
export const sheetDocumentPlace = ({
	documentIds,
	documentId
}: {
	documentIds: readonly string[];
	documentId: string;
}) => byId(documentIds).indexOf(documentId);

/** The document at `place` among a sheet's documents; `undefined` beyond them. */
export const sheetDocumentAt = ({
	documentIds,
	place
}: {
	documentIds: readonly string[];
	place: number;
}): string | undefined => byId(documentIds)[place];

/** Only the readings of the fields a page for `count` guardians has. */
export function sheetReadingsOf({
	readings,
	count
}: {
	readings: readonly FieldReading[];
	count: number;
}): FieldReading[] {
	const fields = sheetFieldsOf(count);
	return readings.filter(({ field }) => fields.includes(field));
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
