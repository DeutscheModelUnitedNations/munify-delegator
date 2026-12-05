import { CombinedError } from '@urql/core';
import { describe, expect, it } from 'vitest';
import { isMaskedApiError } from './maskedApiError';

const masked = { message: 'Unexpected error.', extensions: { code: 'INTERNAL_SERVER_ERROR' } };

describe('isMaskedApiError', () => {
	it('takes an answer carrying only errors the API masked', () => {
		expect(isMaskedApiError(new CombinedError({ graphQLErrors: [masked, masked] }))).toBe(true);
	});

	it('keeps answers with an expected error, a network failure or nothing masked', () => {
		const notFound = { message: 'Nicht gefunden', extensions: { code: 'NOT_FOUND' } };
		expect(isMaskedApiError(new CombinedError({ graphQLErrors: [masked, notFound] }))).toBe(false);
		expect(
			isMaskedApiError(
				new CombinedError({ graphQLErrors: [masked], networkError: new TypeError('Load failed') })
			)
		).toBe(false);
		// the same code with a message of its own is not yoga's mask
		expect(
			isMaskedApiError(
				new CombinedError({
					graphQLErrors: [{ message: 'boom', extensions: { code: 'INTERNAL_SERVER_ERROR' } }]
				})
			)
		).toBe(false);
		expect(isMaskedApiError(new Error('Unexpected error.'))).toBe(false);
		expect(isMaskedApiError(null)).toBe(false);
	});
});
