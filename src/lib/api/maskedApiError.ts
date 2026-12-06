/**
 * What yoga answers for an error it masks (`maskedErrors`), on `/api/graphql` and in the SSR render
 * alike (yoga's own `unexpected` mark is stripped from HTTP answers).
 */
const MASKED_MESSAGE = 'Unexpected error.';
const MASKED_CODE = 'INTERNAL_SERVER_ERROR';

/**
 * Whether urql's error (a `CombinedError`) is only resolver errors the API masked. The API reports each one where it masks it
 * (`reportingMaskError` in `#api/services/maskErrors`), with the cause the answer leaves out, so
 * the page that received the masked answer need not report it again: the server's render
 * (`createRequestFailureLog`) and the browser (`clientErrorHandler`) only warn.
 *
 * Read by shape rather than `instanceof`, as the server's bundle may hold its own copy of urql.
 */
export function isMaskedApiError(error: unknown) {
	if (typeof error !== 'object' || error === null) return false;
	if ('networkError' in error && error.networkError) return false;
	const graphQLErrors = 'graphQLErrors' in error ? error.graphQLErrors : undefined;
	return (
		Array.isArray(graphQLErrors) &&
		graphQLErrors.length > 0 &&
		graphQLErrors.every(isMaskedGraphQLError)
	);
}

function isMaskedGraphQLError(error: unknown) {
	if (typeof error !== 'object' || error === null) return false;
	if (!('message' in error) || error.message !== MASKED_MESSAGE) return false;
	const extensions = 'extensions' in error ? error.extensions : undefined;
	return (
		typeof extensions === 'object' &&
		extensions !== null &&
		'code' in extensions &&
		extensions.code === MASKED_CODE
	);
}
