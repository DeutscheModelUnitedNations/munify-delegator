import { describe, expect, test } from 'vitest';
import { exportStatusBadge, isFinished } from './exportStatus';

describe('exportStatusBadge', () => {
	test('shows an export being built as busy, and a finished one by its outcome', () => {
		expect(exportStatusBadge('QUEUED').busy).toBe(true);
		expect(exportStatusBadge('RUNNING').busy).toBe(true);
		expect(exportStatusBadge('READY').className).toContain('badge-success');
		expect(exportStatusBadge('FAILED').className).toContain('badge-error');
		expect(exportStatusBadge('EXPIRED').className).toBe('badge-ghost');
	});
});

describe('isFinished', () => {
	test('is true once the export is ready, failed or expired', () => {
		expect(isFinished('QUEUED')).toBe(false);
		expect(isFinished('RUNNING')).toBe(false);
		expect(isFinished('READY')).toBe(true);
		expect(isFinished('FAILED')).toBe(true);
		expect(isFinished('EXPIRED')).toBe(true);
	});
});
