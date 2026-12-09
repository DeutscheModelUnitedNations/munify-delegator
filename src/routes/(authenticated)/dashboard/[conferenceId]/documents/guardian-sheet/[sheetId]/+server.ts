import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { guardianSheetDownloader } from '#api/handlers/documentSignature/guardianSheetDownload';
import { downloadGuardianSheetPdf } from '#api/handlers/documentSignature/guardianSheetService';
import { assertSignedIn } from '../../../../../../api/pdf/pdfRequest';
import { createDownloadRenders, renderedPdfResponse } from '../../downloadRenders';

const renders = createDownloadRenders({ prefix: 'guardian-sheet-pdf' });

/**
 * A guardian sheet's PDF, rendered for this download (`renderGuardianSheetPdf`): for the person it
 * is for, their supervisors and participant care (`guardianSheetDownloader`). The first download
 * by the person or a supervisor is recorded before, which fixes their answers
 * (`downloadGuardianSheetPdf`).
 */
export const GET: RequestHandler = async (event) => {
	const userId = assertSignedIn(event.locals);
	const { conferenceId, sheetId } = event.params;
	const downloader = await guardianSheetDownloader({ event, conferenceId, sheetId });
	if (!downloader) error(404, 'Not found');
	return renderedPdfResponse({
		renders,
		userId,
		about: { sheetId },
		render: () =>
			downloadGuardianSheetPdf({ sheetId, userId, downloader, origin: event.url.origin })
	});
};
