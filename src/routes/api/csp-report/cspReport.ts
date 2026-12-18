import { z } from 'zod';

/**
 * Violations of the Content Security Policy as browsers report them (`report-uri`): the legacy
 * `application/csp-report` body (`{ "csp-report": { … } }`) and the Reporting API's list of
 * `csp-violation` reports. Only what tells a violation apart is kept: never the full URL of the
 * page or of what was blocked (they can carry tokens: invitation links, calendar feeds, codes).
 */

/** A report larger than this is no browser's. */
export const MAX_REPORT_BYTES = 16_000;

/** Whether a request announces a body larger than a report (`content-length`), before reading it. */
export function announcesTooLarge(contentLength: string | null) {
	const length = Number(contentLength);
	return Number.isFinite(length) && length > MAX_REPORT_BYTES;
}

/**
 * The violations a report's raw body names, or the status refusing it: 413 for more than a report
 * holds, 400 for no JSON.
 */
export function readReport(raw: string): { violations: CspViolation[] } | { status: 400 | 413 } {
	if (raw.length > MAX_REPORT_BYTES) return { status: 413 };
	let body: unknown;
	try {
		body = JSON.parse(raw);
	} catch {
		return { status: 400 };
	}
	return { violations: violationsOf(body) };
}

const text = z.string().max(2_000).optional().catch(undefined);

const legacyReport = z.object({
	'csp-report': z.object({
		'document-uri': text,
		'violated-directive': text,
		'effective-directive': text,
		'blocked-uri': text,
		'source-file': text
	})
});

const reportingApiReport = z.object({
	type: z.literal('csp-violation'),
	body: z.object({
		documentURL: text,
		effectiveDirective: text,
		blockedURL: text,
		sourceFile: text
	})
});

export interface CspViolation {
	directive: string;
	/** Scheme and host of what was blocked, or the keyword the browser names (`inline`, `eval`). */
	blocked: string;
	/** The path of the page, without its query. */
	page: string;
}

/** `https://host/path?query` → `https://host`; a keyword (`inline`, `eval`, `data`) as it is. */
function originOf(value: string | undefined) {
	if (!value) return 'unknown';
	try {
		const url = new URL(value);
		return url.origin === 'null' ? url.protocol : url.origin;
	} catch {
		return value.slice(0, 40);
	}
}

/** `https://host/path?query` → `/path`. */
function pathOf(value: string | undefined) {
	if (!value) return 'unknown';
	try {
		return new URL(value).pathname.slice(0, 200);
	} catch {
		return 'unknown';
	}
}

/** The violations a report body names; none for anything else. */
export function violationsOf(body: unknown): CspViolation[] {
	const legacy = legacyReport.safeParse(body);
	if (legacy.success) {
		const report = legacy.data['csp-report'];
		return [
			{
				directive: report['effective-directive'] ?? report['violated-directive'] ?? 'unknown',
				blocked: originOf(report['blocked-uri']),
				page: pathOf(report['document-uri'])
			}
		];
	}
	if (!Array.isArray(body)) return [];
	return body.flatMap((entry) => {
		const parsed = reportingApiReport.safeParse(entry);
		if (!parsed.success) return [];
		const report = parsed.data.body;
		return [
			{
				directive: report.effectiveDirective ?? 'unknown',
				blocked: originOf(report.blockedURL),
				page: pathOf(report.documentURL)
			}
		];
	});
}

/**
 * Lets each kind of violation through once in `windowMs`, at most `limit` kinds at a time: every
 * visitor's browser reports the same blocked font on every page, and anybody can post here.
 */
export function createViolationFilter({
	windowMs,
	limit,
	now = Date.now
}: {
	windowMs: number;
	limit: number;
	now?: () => number;
}) {
	const seen = new Map<string, number>();
	return (violation: CspViolation) => {
		const at = now();
		for (const [key, until] of seen) if (until <= at) seen.delete(key);
		const key = `${violation.directive}\n${violation.blocked}`;
		if (seen.has(key) || seen.size >= limit) return false;
		seen.set(key, at + windowMs);
		return true;
	};
}
