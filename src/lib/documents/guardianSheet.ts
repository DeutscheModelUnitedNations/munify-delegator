import type { PageAreas, PaperArea } from '#lib/paperScan/areas';
import type { PaperField } from '#lib/paperScan/fields';
import type { Point } from '#lib/paperScan/markerGeometry';
import type { FieldReading, FieldState } from '#lib/paperScan/readPaper';

/**
 * Where everything a scan reads sits on a guardian sheet (`docs/plans/digital-documents.md`,
 * "Guardian sheet"), in millimetres on A4 from the top left. The sheet is generated, so this is
 * fixed: Typst keeps its text above `SHEET_BODY_BOTTOM` and prints the names and labels around the
 * lines, pdf-lib draws marks, lines and the code exactly here, and the code carries the same areas.
 */

export const SHEET_PAGE = { width: 210, height: 297 };
/** The alignment marks' centres, clockwise from the top left (`#lib/paperScan/markers`). */
export const SHEET_MARKERS: Point[] = [
	{ x: 14, y: 14 },
	{ x: 196, y: 14 },
	{ x: 196, y: 283 },
	{ x: 14, y: 283 }
];
/** The code's square (it grows around its centre where it needs more room to stay readable). */
export const SHEET_CODE = { x: 90, y: 255, side: 30, minSide: 28 };
/** The body text ends here; below are the guardians' lines and the code. */
export const SHEET_BODY_BOTTOM = 190;
/** Where a guardian's name is printed, above their lines. */
export const SHEET_NAME_Y = 196;

const LINE_WIDTH = 75;
const COLUMNS = [20, 115];
const PLACE_DATE_Y = 218;
const SIGNATURE_Y = 243;
/** What is read above a line: up to a millimetre above it, so the line itself is never inside. */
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

const guardianIndexes = (count: number): GuardianIndex[] => (count >= 2 ? [0, 1] : [0]);

/** The lines of each of `count` guardians (one or two), left to right. */
export function guardianLines(count: number): GuardianLines[] {
	return guardianIndexes(count).map((guardianIndex) => ({
		guardianIndex,
		x: COLUMNS[guardianIndex],
		width: LINE_WIDTH,
		placeDateY: PLACE_DATE_Y,
		signatureY: SIGNATURE_Y
	}));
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

/** What the code of a sheet for `count` guardians says about its page. Nothing is printed inside. */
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
