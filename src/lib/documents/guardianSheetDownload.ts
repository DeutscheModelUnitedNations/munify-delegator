import { triggerDownload } from '#lib/utils/downloadHelpers';

/**
 * The guardian sheet's PDF is rendered on each download, by a route of its own (not a stored file):
 * fetched here, so a failed render can be told instead of the browser saving an error page.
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

/** The file name a `content-disposition` header names (`filename*=UTF-8''…`), if any. */
export function fileNameOf(disposition: string | null): string | undefined {
	const encoded = disposition?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
	if (!encoded) return undefined;
	try {
		return decodeURIComponent(encoded);
	} catch {
		return undefined;
	}
}

/** Renders the sheet and saves it in the browser; throws when the server could not. */
export async function downloadGuardianSheet({
	conferenceId,
	sheetId
}: {
	conferenceId: string;
	sheetId: string;
}) {
	await downloadRendered(guardianSheetPath({ conferenceId, sheetId }));
}

/** Renders several sheets as one PDF (`guardianSheetsPath`) and saves it; throws when it failed. */
export async function downloadGuardianSheets(request: Parameters<typeof guardianSheetsPath>[0]) {
	await downloadRendered(guardianSheetsPath(request));
}

async function downloadRendered(path: string) {
	const response = await fetch(path);
	if (!response.ok) throw new Error(`Rendering the guardian sheet answered ${response.status}`);
	triggerDownload({
		blob: await response.blob(),
		filename: fileNameOf(response.headers.get('content-disposition')) ?? 'guardian-sheet.pdf'
	});
}
