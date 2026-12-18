import { describe, expect, test } from 'vitest';
import {
	announcesTooLarge,
	createViolationFilter,
	MAX_REPORT_BYTES,
	readReport,
	violationsOf
} from './cspReport';

describe('violationsOf', () => {
	test('reads a report-uri report, keeping no query or path of what was blocked', () => {
		expect(
			violationsOf({
				'csp-report': {
					'document-uri': 'https://app.example/auth/accept-invitation?token=secret',
					'violated-directive': 'font-src',
					'effective-directive': 'font-src',
					'blocked-uri': 'https://fonts.gstatic.com/s/outfit.woff2?x=1'
				}
			})
		).toEqual([
			{
				directive: 'font-src',
				blocked: 'https://fonts.gstatic.com',
				page: '/auth/accept-invitation'
			}
		]);
	});

	test('reads the Reporting API list and keywords like inline', () => {
		expect(
			violationsOf([
				{
					type: 'csp-violation',
					body: {
						documentURL: 'https://app.example/dashboard',
						effectiveDirective: 'script-src-elem',
						blockedURL: 'inline'
					}
				},
				{ type: 'deprecation', body: {} }
			])
		).toEqual([{ directive: 'script-src-elem', blocked: 'inline', page: '/dashboard' }]);
	});

	test('finds nothing in anything else', () => {
		expect(violationsOf({ hello: 'world' })).toEqual([]);
		expect(violationsOf('csp')).toEqual([]);
		expect(violationsOf(null)).toEqual([]);
	});
});

describe('createViolationFilter', () => {
	const violation = { directive: 'img-src', blocked: 'https://x.example', page: '/a' };

	test('lets each kind through once a window, whatever page it came from', () => {
		let now = 0;
		const isNew = createViolationFilter({ windowMs: 1000, limit: 10, now: () => now });
		expect(isNew(violation)).toBe(true);
		expect(isNew({ ...violation, page: '/b' })).toBe(false);
		now = 1000;
		expect(isNew(violation)).toBe(true);
	});

	test('keeps at most `limit` kinds at a time', () => {
		const isNew = createViolationFilter({ windowMs: 1000, limit: 1, now: () => 0 });
		expect(isNew(violation)).toBe(true);
		expect(isNew({ ...violation, blocked: 'https://y.example' })).toBe(false);
	});
});

describe('announcesTooLarge and readReport', () => {
	test('refuses a body announced or found larger than a report', () => {
		expect(announcesTooLarge(String(MAX_REPORT_BYTES + 1))).toBe(true);
		expect(announcesTooLarge(String(MAX_REPORT_BYTES))).toBe(false);
		expect(announcesTooLarge(null)).toBe(false);
		expect(announcesTooLarge('not a number')).toBe(false);
		expect(readReport('x'.repeat(MAX_REPORT_BYTES + 1))).toEqual({ status: 413 });
	});

	test('refuses what is no JSON, and reads the violations of a report', () => {
		expect(readReport('{')).toEqual({ status: 400 });
		expect(readReport('{}')).toEqual({ violations: [] });
		const report = readReport(
			JSON.stringify({
				'csp-report': {
					'document-uri': 'https://example.org/a?token=secret',
					'effective-directive': 'script-src-elem',
					'blocked-uri': 'inline'
				}
			})
		);
		expect('violations' in report && report.violations).toHaveLength(1);
	});
});
