import { error, isHttpError } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { guardianSheetDownloader } from '#api/handlers/documentSignature/guardianSheetDownload';
import {
	recordOwnSheetDownload,
	renderGuardianSheetPdf
} from '#api/handlers/documentSignature/guardianSheetService';
import { logger } from '#lib/logger';
import { assertSignedIn } from '../../../../../../api/pdf/pdfRequest';
import { createDownloadRenders } from '../../downloadRenders';

const renders = createDownloadRenders('guardian-sheet-pdf');

/**
 * A guardian sheet's PDF, rendered for this download (`renderGuardianSheetPdf`): for the person it
 * is for and participant care (`guardianSheetDownloader`). The person's own first download is
 * recorded before, which fixes their answers (`recordOwnSheetDownload`).
 */
export const GET: RequestHandler = async (event) => {
	const userId = assertSignedIn(event.locals);
	const { conferenceId, sheetId } = event.params;
	const downloader = await guardianSheetDownloader({ event, conferenceId, sheetId });
	if (!downloader) error(404, 'Not found');
	const release = await renders.take(userId);
	try {
		if (downloader === 'OWN') await recordOwnSheetDownload(sheetId);
		const pdf = await renderGuardianSheetPdf({ sheetId, origin: event.url.origin });
		if (!pdf) error(404, 'Not found');
		return new Response(new Uint8Array(pdf.bytes), {
			headers: {
				'content-type': 'application/pdf',
				'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(pdf.fileName)}`,
				'cache-control': 'private, no-store'
			}
		});
	} catch (failure) {
		if (isHttpError(failure)) throw failure;
		logger.error('Rendering a guardian sheet failed', { sheetId, error: String(failure) });
		error(500, 'The PDF could not be made');
	} finally {
		release();
	}
};
