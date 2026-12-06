import { maskError, type MaskError } from 'graphql-yoga';

/**
 * What graphql wraps a resolver error in (`GraphQLError`), read by shape: yoga may hold another
 * copy of graphql than the code reading it (vitest loads the two differently).
 */
function wrappedOf(error: unknown) {
	if (typeof error !== 'object' || error === null) return undefined;
	const path = 'path' in error && Array.isArray(error.path) ? error.path : undefined;
	const originalError =
		'originalError' in error && error.originalError instanceof Error
			? error.originalError
			: undefined;
	return { path, originalError };
}

/**
 * yoga's `maskError`, reporting each error it masks. yoga answers an unexpected resolver error
 * (anything not thrown as a `GraphQLError`, such as a failed statement) as "Unexpected error." and
 * logs the cause only to its own logger (`graphqlLogger`, kept out of Sentry), so Bugsink got the
 * masked answer, from the browser or the SSR render, without cause or field. Now the cause is
 * reported here, with the field it failed in (`conference.delegations.0.school`). Expected errors
 * (`apiError`, NOT_FOUND, the database's rules) pass unmasked and unreported.
 */
export function reportingMaskError({
	report,
	mask = maskError
}: {
	report: (failure: { error: unknown; path: string | undefined }) => void;
	mask?: MaskError;
}): MaskError {
	return (error, message, isDev, context) => {
		const masked = mask(error, message, isDev, context);
		if (masked === error) return masked;
		const wrapped = wrappedOf(error);
		report({ error: wrapped?.originalError ?? error, path: wrapped?.path?.join('.') });
		return masked;
	};
}
