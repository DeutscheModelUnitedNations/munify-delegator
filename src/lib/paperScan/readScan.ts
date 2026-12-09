import { sheetAreas } from '#lib/documents/guardianSheet';
import { parseSignedCode } from '#lib/signedCode/signedCode';
import type { PageAreas } from './areas';
import type { FoundMarker } from './markers';
import { pageZones, readPaper, type FieldReading, type FieldZone } from './readPaper';
import type { Picture } from './picture';

/**
 * The size, marks and fields of the page whose code is `code`: a guardian sheet's signature page's,
 * the same on every one, read for two guardians before anybody knows the sheet (`sheetReadingsOf`
 * keeps those of the guardians it has); `null` for a code of no such page.
 */
export function pageOfCode(code: string): PageAreas | null {
	return parseSignedCode(code)?.claims.kind === 'print' ? sheetAreas(2) : null;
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
	const areas = pageOfCode(code);
	return areas ? readPaper({ picture, areas, located }) : [];
}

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
	const areas = pageOfCode(code);
	return areas && pageZones({ areas, located });
}
