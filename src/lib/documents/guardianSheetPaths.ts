/**
 * Where guardian sheets are rendered. Kept apart from the download module, which pulls in browser
 * state (`$app/env`) the e2e suite, importing these paths in Node, cannot resolve.
 */

/** Where a sheet's PDF is rendered. */
export const guardianSheetPath = ({
	conferenceId,
	sheetId
}: {
	conferenceId: string;
	sheetId: string;
}) => `/dashboard/${conferenceId}/documents/guardian-sheet/${sheetId}`;
