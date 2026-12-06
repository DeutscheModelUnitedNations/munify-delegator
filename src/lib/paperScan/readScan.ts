import { parseSignedCode } from '#lib/signedCode/signedCode';
import { decodeAreas, type PageAreas } from './areas';
import type { PaperField } from './fields';
import type { FoundMarker } from './markers';
import { pageZones, readPaper, type FieldReading, type FieldZone } from './readPaper';
import type { Picture } from './picture';

/** The fields a page's code says it carries; `null` for a code of a page without any. */
function areasOfCode(code: string): PageAreas | null {
	const areas = pageOfCode(code);
	return areas && areas.areas.length > 0 ? areas : null;
}

/** The size and marks of the page whose code is `code`; `null` for a code that does not say. */
export function pageOfCode(code: string): PageAreas | null {
	const claims = parseSignedCode(code)?.claims;
	return claims?.kind === 'print' && claims.areas ? decodeAreas(claims.areas) : null;
}

/**
 * The fields of the page whose code is `code`, read off `picture`: `[]` for a page without any,
 * `null` when the page is not wholly readable in the picture (`readPaper`).
 */
export function readPageOfCode({
	picture,
	code,
	located
}: {
	picture: Picture;
	code: string;
	/** The markers in the picture, where they were looked for already. */
	located?: readonly FoundMarker[];
}): FieldReading[] | null {
	const areas = areasOfCode(code);
	return areas ? readPaper({ picture, areas, located }) : [];
}

/**
 * The guardian sheet a page's code names (`docs/plans/digital-documents.md`), if it is one's, and
 * the document signed on it (none on sheets printed before each document had its own page).
 */
export function sheetPageOfCode(
	code: string | null
): { sheetId: string; documentId?: string } | undefined {
	const claims = code ? parseSignedCode(code)?.claims : undefined;
	if (claims?.kind !== 'print' || !claims.sheetId) return undefined;
	const { sheetId, documentId } = claims;
	return documentId ? { sheetId, documentId } : { sheetId };
}

/** The fields printed on the page whose code is `code`; none for a page without any. */
export const fieldsOfCode = (code: string): PaperField[] =>
	areasOfCode(code)?.areas.map(({ field }) => field) ?? [];

/**
 * Where the fields of the page whose code is `code` are read in a picture whose markers are
 * `located`; `null` for a page without any, or where the markers do not tell how it lies.
 */
export function zonesOfCode({
	code,
	located
}: {
	code: string;
	located: readonly FoundMarker[];
}): FieldZone[] | null {
	const areas = areasOfCode(code);
	return areas && pageZones({ areas, located });
}
