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
		// the same code with a message of its own is not rumble's mask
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

	// #837: urql wraps what its fetch source throws as the network error
	it('takes a masked answer urql wrapped as the network error', () => {
		const wrapped = new CombinedError({
			networkError: new CombinedError({ graphQLErrors: [masked] })
		});
		expect(wrapped.message).toBe('[Network] [GraphQL] Unexpected error.');
		expect(isMaskedApiError(wrapped)).toBe(true);
	});

	it('keeps a wrapped answer that is not only masked errors, and unwraps once only', () => {
		const notFound = { message: 'Nicht gefunden', extensions: { code: 'NOT_FOUND' } };
		expect(
			isMaskedApiError(
				new CombinedError({
					networkError: new CombinedError({ graphQLErrors: [masked, notFound] })
				})
			)
		).toBe(false);
		// only the message, not the answer: nothing says the API reported it
		expect(
			isMaskedApiError(
				new CombinedError({ networkError: new Error('[GraphQL] Unexpected error.') })
			)
		).toBe(false);
		const twice = new CombinedError({
			networkError: new CombinedError({
				networkError: new CombinedError({ graphQLErrors: [masked] })
			})
		});
		expect(isMaskedApiError(twice)).toBe(false);
	});
});
