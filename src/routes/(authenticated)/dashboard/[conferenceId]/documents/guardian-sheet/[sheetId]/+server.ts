import { error, isHttpError } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { redisClient } from '#api/services/redisClient';
import { createAttemptLimiter, createCounter } from '#api/services/failureLimit';
import { guardianSheetDownloader } from '#api/handlers/documentSignature/guardianSheetDownload';
import {
	recordOwnSheetDownload,
	renderGuardianSheetPdf
} from '#api/handlers/documentSignature/guardianSheetService';
import { logger } from '#lib/logger';
import { assertSignedIn, createCompileSlots } from '../../../../../../api/pdf/pdfRequest';

/** Downloads one account may start in ten minutes: a few prints and retries, no more. */
const RENDERS_PER_WINDOW = 20;
const WINDOW_SECONDS = 10 * 60;

const renderLimiter = createAttemptLimiter({
	counter: createCounter({
		redis: redisClient({ lazyConnect: true }),
		prefix: 'guardian-sheet-pdf',
		limit: RENDERS_PER_WINDOW,
		windowSeconds: WINDOW_SECONDS
	}),
	refused: () => error(429, 'Too many PDF requests, please try again later')
});
const renderSlots = createCompileSlots(2);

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
	await renderLimiter.take(userId);
	const release = renderSlots.take();
	if (!release) error(503, 'Busy, please try again in a moment');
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
