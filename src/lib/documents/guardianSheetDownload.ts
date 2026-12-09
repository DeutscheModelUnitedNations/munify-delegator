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
	const response = await fetch(guardianSheetPath({ conferenceId, sheetId }));
	if (!response.ok) throw new Error(`Rendering the guardian sheet answered ${response.status}`);
	// loaded here: the e2e suite imports this module in Node, where the helpers' `$app/env` is missing
	const { triggerDownload } = await import('#lib/utils/downloadHelpers');
	triggerDownload({
		blob: await response.blob(),
		filename: fileNameOf(response.headers.get('content-disposition')) ?? 'guardian-sheet.pdf'
	});
}
