import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { guardianSheetDownloader } from '#api/handlers/documentSignature/guardianSheetDownload';
import { downloadGuardianSheetsPdf } from '#api/handlers/documentSignature/guardianSheetService';
import { guardianSheetsRequest } from '#lib/documents/guardianSheetDownload';
import { assertSignedIn } from '../../../../../api/pdf/pdfRequest';
import { createDownloadRenders, renderedPdfResponse } from '../downloadRenders';

/** A download here renders up to a class's sheets: a few per account in ten minutes. */
const renders = createDownloadRenders({ prefix: 'guardian-sheets-pdf', limit: 5 });

/**
 * Several guardian sheets as one PDF (`guardianSheetsPath`), for a supervisor printing them for
 * their students: only the pages that are signed and sent, unless all are asked for. Every sheet
 * must be one the caller may download (`guardianSheetDownloader`, 404 otherwise); a supervisor's
 * first download fixes each person's answers, as the person's own does. Each sheet keeps its own
 * page numbers.
 */
export const GET: RequestHandler = async (event) => {
	const userId = assertSignedIn(event.locals);
	const { conferenceId } = event.params;
	const request = guardianSheetsRequest(event.url.searchParams);
	if (!request) error(400, 'Name between one and forty sheets');
	const sheets = await Promise.all(
		request.sheetIds.map(async (sheetId) => ({
			sheetId,
			downloader: await guardianSheetDownloader({ event, conferenceId, sheetId })
		}))
	);
	const allowed = sheets.flatMap(({ sheetId, downloader }) =>
		downloader ? [{ sheetId, downloader }] : []
	);
	if (allowed.length < sheets.length) error(404, 'Not found');
	return renderedPdfResponse({
		renders,
		userId,
		about: { sheetIds: request.sheetIds },
		render: () =>
			downloadGuardianSheetsPdf({
				sheets: allowed,
				userId,
				origin: event.url.origin,
				signaturePagesOnly: !request.allPages
			})
	});
};
