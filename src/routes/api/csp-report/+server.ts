import type { RequestHandler } from './$types';
import { logger } from '#lib/logger';
import { createViolationFilter, MAX_REPORT_BYTES, violationsOf } from './cspReport';

/** Each kind of violation is logged once an hour, a hundred kinds at most. */
const isNew = createViolationFilter({ windowMs: 60 * 60_000, limit: 100 });

/**
 * Where browsers report what the report-only part of the Content Security Policy would have
 * blocked (`csp` in `vite.config.ts`). Public, as browsers report without a session; it answers
 * nothing and logs each kind of violation once in a while, as a warning.
 */
export const POST: RequestHandler = async ({ request }) => {
	const length = Number(request.headers.get('content-length'));
	if (Number.isFinite(length) && length > MAX_REPORT_BYTES)
		return new Response(null, { status: 413 });
	const raw = await request.text();
	if (raw.length > MAX_REPORT_BYTES) return new Response(null, { status: 413 });
	let body: unknown;
	try {
		body = JSON.parse(raw);
	} catch {
		return new Response(null, { status: 400 });
	}
	for (const violation of violationsOf(body)) {
		if (isNew(violation))
			logger.warn('The content security policy would block something', violation);
	}
	return new Response(null, { status: 204 });
};
