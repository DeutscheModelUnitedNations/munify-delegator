import { describe, expect, test } from 'vitest';
import { auditOutcomeBadge, formatAuditArguments, formatAuditTime } from './auditEntry';

describe('formatAuditTime', () => {
	test("shows the conference's wall-clock time, whatever zone the runtime is in", () => {
		// 21:06:53 UTC is 22:06:53 in Berlin in winter
		expect(
			formatAuditTime({
				createdAt: '2026-12-07T21:06:53.000Z',
				timeZone: 'Europe/Berlin',
				locale: 'de'
			})
		).toBe('07.12.26, 22:06:53');
		expect(
			formatAuditTime({
				createdAt: new Date('2026-07-07T21:06:53.000Z'),
				timeZone: 'Europe/Berlin',
				locale: 'de'
			})
		).toBe('07.07.26, 23:06:53');
	});
});

describe('auditOutcomeBadge', () => {
	test('colours each outcome', () => {
		expect(auditOutcomeBadge('OK').class).toBe('badge-success');
		expect(auditOutcomeBadge('REFUSED').class).toBe('badge-warning');
		expect(auditOutcomeBadge('ERROR').class).toBe('badge-error');
	});
});

describe('formatAuditArguments', () => {
	test('leaves out what says nothing', () => {
		expect(formatAuditArguments(null)).toBe('');
		expect(formatAuditArguments(undefined)).toBe('');
		expect(formatAuditArguments({})).toBe('');
	});

	test('writes the arguments in one line', () => {
		expect(formatAuditArguments({ conferenceId: 'c1', limit: 5 })).toBe(
			'{"conferenceId":"c1","limit":5}'
		);
	});
});
