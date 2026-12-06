import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { logger } from '#lib/logger';
import { ownSignedDocumentsPdf } from '#api/handlers/documentSignature/signedDocumentsPdf';
import { assertSignedIn } from '../../../../../api/pdf/pdfRequest';
import { createDownloadRenders } from '../downloadRenders';

const renders = createDownloadRenders('signed-documents-pdf');

/**
 * The one PDF of everything the caller signed in the conference (`ownSignedDocumentsPdf`): their
 * signatures' PDFs merged, then the documents they refer to, rendered now and never stored. 404
 * without any, 409 while one is still being rendered.
 */
export const GET: RequestHandler = async (event) => {
	const userId = assertSignedIn(event.locals);
	const { conferenceId } = event.params;
	const release = await renders.take(userId);
	const pdf = await ownSignedDocumentsPdf({ userId, conferenceId })
		.catch((failure: unknown) => {
			logger.error('Making the PDF of all signed documents failed', {
				conferenceId,
				error: String(failure)
			});
			error(500, 'The PDF could not be made');
		})
		.finally(release);
	if (!pdf) error(404, 'Not found');
	if (pdf === 'pending') error(409, 'Still being made, please try again in a moment');
	return new Response(new Uint8Array(pdf.bytes), {
		headers: {
			'content-type': 'application/pdf',
			'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(pdf.fileName)}`,
			'cache-control': 'private, no-store'
		}
	});
};
