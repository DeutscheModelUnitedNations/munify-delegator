import { CombinedError } from '@urql/core';

/**
 * The failures a client acts on instead of just showing their message.
 *
 * The message of an error is text for a person and is translated into their language, so code
 * must never branch on it. An error the client has to recognise carries one of these (the server
 * side is `apiError` in `#api/services/errors`). Add a code here first; both sides then fail to
 * compile until they agree.
 */
const ERROR_CODES = [
	/** There is no signed-in user. */
	'UNAUTHENTICATED',
	/** The caller is signed in but may not do this. */
	'FORBIDDEN',
	/** The row does not exist, or the caller's abilities do not let them see it. */
	'NOT_FOUND',
	/** An argument is missing, malformed, or names something that does not belong where it is used. */
	'INVALID_INPUT',
	/** The request is fine but the current state refuses it: already done, taken, closed, blocked. */
	'CONFLICT',
	/** The person was already scanned in this attendance session. */
	'ALREADY_SCANNED',
	/** The identity provider's email belongs to another account. */
	'EMAIL_CONFLICT',
	/** Too many wrong codes in a short time; the caller has to wait before trying again. */
	'TOO_MANY_ATTEMPTS',
	/** A participant has to accept the message service's terms before they write. */
	'TERMS_NOT_ACCEPTED'
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

function isErrorCode(value: unknown): value is ErrorCode {
	return ERROR_CODES.some((code) => code === value);
}

/**
 * How a code rumble has no word for travels: rumble answers a closed set of codes and drops
 * extensions of the app's own, but passes on the `columns` an error names.
 */
const CODE_NOTE = 'code=';
export const codeNote = (code: ErrorCode) => `${CODE_NOTE}${code}`;

type AnsweredError = { extensions?: Record<string, unknown> };

function notesOf({ extensions }: AnsweredError): string[] {
	const columns: unknown = extensions?.columns;
	return Array.isArray(columns) ? columns.filter((note) => typeof note === 'string') : [];
}

/** The app's code of one answered error, undefined for a fault of the API. */
export function codeOfError(error: AnsweredError): ErrorCode | undefined {
	const noted = notesOf(error)
		.find((note) => note.startsWith(CODE_NOTE))
		?.slice(CODE_NOTE.length);
	if (isErrorCode(noted)) return noted;
	const code: unknown = error.extensions?.code;
	// rumble's own refusals of malformed input
	if (code === 'BAD_REQUEST') return 'INVALID_INPUT';
	return isErrorCode(code) ? code : undefined;
}

/** The code a failed operation carries, if the API gave it one. */
export function errorCodeOf(err: unknown): ErrorCode | undefined {
	if (!(err instanceof CombinedError)) return undefined;
	for (const graphQLError of err.graphQLErrors) {
		const code = codeOfError(graphQLError);
		if (code) return code;
	}
	return undefined;
}

/**
 * Whether a failed operation is only refusals the API worded for the person: it answered, and every
 * error carries a code (`apiError`, a failed argument schema, a database rule). Those are expected
 * outcomes (not found, a conflict, the session ended) that the person sees in a toast or the login
 * redirect, not faults of the app; one uncoded error among them makes the whole failure unexpected.
 */
export function isCodedApiError(err: unknown) {
	if (!(err instanceof CombinedError) || err.networkError) return false;
	return (
		err.graphQLErrors.length > 0 &&
		err.graphQLErrors.every((graphQLError) => codeOfError(graphQLError) !== undefined)
	);
}

export function hasErrorCode({ err, code }: { err: unknown; code: ErrorCode }) {
	return errorCodeOf(err) === code;
}

/**
 * The message the API worded for the person, in their language: every error carrying a code (an
 * `apiError`, a failed argument schema, a database rule) is an `m.…()` message. Undefined for any
 * other failure (network, unexpected server error), whose message is not meant for them.
 */
export function apiErrorMessageOf(err: unknown) {
	if (!(err instanceof CombinedError)) return undefined;
	return err.graphQLErrors.find((graphQLError) => codeOfError(graphQLError) !== undefined)?.message;
}

/**
 * The message of a refusal of the current state (CONFLICT), which the person can act on; undefined
 * for any other failure, whose message is not meant for them.
 */
export function conflictMessageOf(err: unknown) {
	if (!(err instanceof CombinedError) || !hasErrorCode({ err, code: 'CONFLICT' })) {
		return undefined;
	}
	return err.graphQLErrors[0]?.message;
}

/** Whether an operation failed before the API answered: offline, aborted, the server unreachable. */
export function isNetworkError(err: unknown) {
	return err instanceof CombinedError && err.networkError !== undefined;
}
