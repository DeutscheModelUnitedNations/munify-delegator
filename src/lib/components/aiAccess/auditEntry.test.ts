import { describe, expect, test } from 'vitest';
import { auditOutcomeBadge, formatAuditArguments } from './auditEntry';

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
