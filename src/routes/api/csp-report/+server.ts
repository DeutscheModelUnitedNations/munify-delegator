import type { RequestHandler } from './$types';
import { logger } from '#lib/logger';
import { announcesTooLarge, createViolationFilter, readReport } from './cspReport';

/** Each kind of violation is logged once an hour, a hundred kinds at most. */
const isNew = createViolationFilter({ windowMs: 60 * 60_000, limit: 100 });

/**
 * Where browsers report what the report-only part of the Content Security Policy would have
 * blocked (`csp` in `vite.config.ts`). Public, as browsers report without a session; it answers
 * nothing and logs each kind of violation once in a while, as a warning.
 */
export const POST: RequestHandler = async ({ request }) => {
	if (announcesTooLarge(request.headers.get('content-length'))) {
		return new Response(null, { status: 413 });
	}
	const report = readReport(await request.text());
	if ('status' in report) return new Response(null, { status: report.status });
	for (const violation of report.violations.filter((violation) => isNew(violation))) {
		logger.warn('The content security policy would block something', violation);
	}
	return new Response(null, { status: 204 });
};
