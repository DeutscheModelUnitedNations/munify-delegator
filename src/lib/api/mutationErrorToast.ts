import type { CombinedError, Exchange } from '@urql/core';
import { toast } from 'svelte-sonner';
import { pipe, tap } from 'wonka';
import { browser } from '$app/env';
import { errorToastMessage, wasErrorShown } from '#lib/utils/toast';
import { errorCodeOf, hasErrorCode } from './errorCodes';

/** Mutation failures this exchange made sure the person sees. */
const surfacedErrors = new WeakSet<CombinedError>();

/**
 * Toasts a failed mutation unless its caller showed it by then. The check waits a task: the
 * rejected promise reaches the caller's `catch` and `toast.promise` as microtasks, which all run
 * first, so a caller that handles the failure (`errorToastMessage`, `markErrorShown`) is always
 * heard before this decides.
 */
function toastUnlessShown(error: CombinedError) {
	surfacedErrors.add(error);
	setTimeout(() => {
		if (!wasErrorShown(error)) toast.error(errorToastMessage(error));
	});
}

/**
 * Whether an error is a mutation the API refused with a code, which the person was shown. Such a
 * refusal is an answer, not a fault: a caller may leave it uncaught, and it is neither reported to
 * Bugsink from the browser (the server logs it) nor logged as an unhandled rejection. Failures
 * without a code - the server broke, the network is gone - are still reported.
 */
export function isSurfacedRefusal(error: unknown) {
	return (
		typeof error === 'object' &&
		error !== null &&
		surfacedErrors.has(error as CombinedError) &&
		errorCodeOf(error) !== undefined
	);
}

/**
 * Makes sure no failed mutation goes unnoticed: a button whose mutation the API refused used to do
 * nothing at all when its handler had no `catch`. Every failure a caller does not show itself is
 * toasted with the message the API worded for the person, so callers need no `catch` just to toast.
 * Browser only. A missing sign-in is left to `loginRedirectExchange`, which sends the visitor to
 * sign in instead.
 */
export const mutationErrorToastExchange: Exchange = ({ forward }) => {
	return (operations) =>
		pipe(
			forward(operations),
			tap((result) => {
				if (
					browser &&
					result.operation.kind === 'mutation' &&
					result.error &&
					!hasErrorCode({ err: result.error, code: 'UNAUTHENTICATED' })
				) {
					toastUnlessShown(result.error);
				}
			})
		);
};
