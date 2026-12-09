import { triggerDownload } from '#lib/utils/downloadHelpers';
import { guardianSheetPath, guardianSheetsPath } from './guardianSheetPaths';

/**
 * The guardian sheet's PDF is rendered on each download, by a route of its own (not a stored file):
 * fetched here, so a failed render can be told instead of the browser saving an error page.
 */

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
