import { codeOfError } from '../../src/lib/api/errorCodes';

/** The app's code of the first error of an answer: what the client reads, not rumble's own code. */
export function codeOf(result: { errors?: { extensions?: object }[] } | undefined) {
	const error = result?.errors?.[0];
	return error && codeOfError({ extensions: { ...error.extensions } });
}
