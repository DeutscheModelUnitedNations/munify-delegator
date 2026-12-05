import { GraphQLError } from 'graphql';
import type { MaskError } from 'graphql-yoga';
import { describe, expect, it, vi } from 'vitest';
import { reportingMaskError } from './maskErrors';

/**
 * yoga's rule (`maskError`), with this test's graphql: vitest loads yoga with another copy of
 * graphql, whose `GraphQLError` the errors made here are not.
 */
const mask: MaskError = (error, message) => {
	const expected =
		error instanceof GraphQLError &&
		(error.originalError == null || error.originalError instanceof GraphQLError);
	if (expected) return error;
	return new GraphQLError(message, { extensions: { code: 'INTERNAL_SERVER_ERROR' } });
};

describe('reportingMaskError', () => {
	it('masks an unexpected resolver error and reports its cause and field', () => {
		const report = vi.fn();
		const cause = new Error('relation "conference" does not exist');
		const wrapped = new GraphQLError(cause.message, {
			path: ['conference', 'delegations', 0],
			originalError: cause
		});

		const masked = reportingMaskError({ report, mask })(wrapped, 'Unexpected error.', false);

		expect(masked).toMatchObject({ message: 'Unexpected error.' });
		expect(report).toHaveBeenCalledWith({ error: cause, path: 'conference.delegations.0' });
	});

	it('reports an error thrown outside a field without a path', () => {
		const report = vi.fn();
		const cause = new Error('boom');
		reportingMaskError({ report, mask })(cause, 'Unexpected error.', false);
		expect(report).toHaveBeenCalledWith({ error: cause, path: undefined });
	});

	it('passes expected errors on unmasked and unreported', () => {
		const report = vi.fn();
		const expected = new GraphQLError('Nicht gefunden', {
			path: ['conference'],
			extensions: { code: 'NOT_FOUND' }
		});
		expect(reportingMaskError({ report, mask })(expected, 'Unexpected error.', false)).toBe(
			expected
		);
		expect(report).not.toHaveBeenCalled();
	});

	it("masks with yoga's own rule by default", () => {
		const report = vi.fn();
		const cause = new Error('boom');
		const masked = reportingMaskError({ report })(cause, 'Unexpected error.', false);
		expect(masked).toMatchObject({
			message: 'Unexpected error.',
			extensions: { code: 'INTERNAL_SERVER_ERROR', unexpected: true }
		});
		expect(report).toHaveBeenCalledWith({ error: cause, path: undefined });
	});
});
