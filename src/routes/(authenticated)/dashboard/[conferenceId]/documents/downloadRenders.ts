import { error } from '@sveltejs/kit';
import { redisClient } from '#api/services/redisClient';
import { createAttemptLimiter, createCounter } from '#api/services/failureLimit';
import { createCompileSlots } from '../../../../api/pdf/pdfRequest';

/** Downloads one account may start in ten minutes: a few prints and retries, no more. */
const RENDERS_PER_WINDOW = 20;
const WINDOW_SECONDS = 10 * 60;

/**
 * The limits of a PDF compiled for each download (the guardians' document, the one PDF of all
 * signed): `RENDERS_PER_WINDOW` per account in ten minutes (429 beyond), two compiles at a time
 * (503 beyond). `take` answers the function that gives the compile slot back.
 */
export function createDownloadRenders(prefix: string) {
	const limiter = createAttemptLimiter({
		counter: createCounter({
			redis: redisClient({ lazyConnect: true }),
			prefix,
			limit: RENDERS_PER_WINDOW,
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
