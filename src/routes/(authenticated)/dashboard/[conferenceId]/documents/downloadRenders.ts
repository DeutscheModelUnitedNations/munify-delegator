import { error, isHttpError } from '@sveltejs/kit';
import { pdfResponse } from '#api/services/fileResponse';
import { logger } from '#lib/logger';
import { redisClient } from '#api/services/redisClient';
import { createAttemptLimiter, createCounter } from '#api/services/failureLimit';
import { createCompileSlots } from '../../../../api/pdf/pdfRequest';

/** Downloads one account may start in ten minutes: a few prints and retries, no more. */
const RENDERS_PER_WINDOW = 20;
const WINDOW_SECONDS = 10 * 60;

/**
 * The limits of a PDF compiled for each download (the guardians' document, the one PDF of all
 * signed): `limit` (`RENDERS_PER_WINDOW` unless given) per account in ten minutes (429 beyond), two compiles at a time
 * (503 beyond). `take` answers the function that gives the compile slot back.
 */
export function createDownloadRenders({
	prefix,
	limit = RENDERS_PER_WINDOW
}: {
	prefix: string;
	/** Downloads per account in ten minutes. */
	limit?: number;
}) {
	const limiter = createAttemptLimiter({
		counter: createCounter({
			redis: redisClient({ lazyConnect: true }),
			prefix,
			limit,
			windowSeconds: WINDOW_SECONDS
		}),
		refused: () => error(429, 'Too many PDF requests, please try again later')
	});
	const slots = createCompileSlots(2);
	return {
		async take(userId: string) {
			await limiter.take(userId);
			const release = slots.take();
			if (!release) error(503, 'Busy, please try again in a moment');
			return release;
		}
	};
}

export type DownloadRenders = ReturnType<typeof createDownloadRenders>;

/**
 * Answers the PDF `render` makes, within the limits of `renders` for `userId`: 404 when it finds
 * nothing, 500 (reported with `about`) when it fails.
 */
export async function renderedPdfResponse({
	renders,
	userId,
	about,
	render
}: {
	renders: Pick<DownloadRenders, 'take'>;
	userId: string;
	/** What the failure is reported with. */
	about: Record<string, unknown>;
	render: () => Promise<{ bytes: Uint8Array; fileName: string } | null>;
}) {
	const release = await renders.take(userId);
	try {
		const pdf = await render();
		if (!pdf) error(404, 'Not found');
		return pdfResponse(pdf);
	} catch (failure) {
		if (isHttpError(failure)) throw failure;
		logger.error('Rendering a PDF for download failed', { ...about, error: String(failure) });
		error(500, 'The PDF could not be made');
	} finally {
		release();
	}
}
