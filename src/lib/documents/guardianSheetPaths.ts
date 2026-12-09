/**
 * Where guardian sheets are rendered, and what a download of several asks for. No browser code
 * here: the e2e suite and the server route import it too.
 */

/** Where a sheet's PDF is rendered. */
export const guardianSheetPath = ({
	conferenceId,
	sheetId
}: {
	conferenceId: string;
	sheetId: string;
}) => `/dashboard/${conferenceId}/documents/guardian-sheet/${sheetId}`;

/** Sheets one download of several may hold: a class, not the whole conference. */
export const MAX_SHEETS_PER_DOWNLOAD = 40;

/**
 * Where several sheets are rendered as one PDF (a supervisor printing them for their students),
 * only the pages that are signed and sent unless `allPages`.
 */
export function guardianSheetsPath({
	conferenceId,
	sheetIds,
	allPages = false
}: {
	conferenceId: string;
	sheetIds: readonly string[];
	allPages?: boolean;
}) {
	const query = new URLSearchParams(sheetIds.map((sheetId) => ['sheet', sheetId]));
	if (allPages) query.set('pages', 'all');
	return `/dashboard/${conferenceId}/documents/guardian-sheets?${query}`;
}

/**
 * What a download of several sheets asks for (`guardianSheetsPath`): the sheets, once each, and
 * whether all their pages. Undefined for none or more than `MAX_SHEETS_PER_DOWNLOAD`.
 */
export function guardianSheetsRequest(query: URLSearchParams) {
	const sheetIds = [...new Set(query.getAll('sheet').filter((id) => id.length > 0))];
	if (sheetIds.length === 0 || sheetIds.length > MAX_SHEETS_PER_DOWNLOAD) return undefined;
	return { sheetIds, allPages: query.get('pages') === 'all' };
}
