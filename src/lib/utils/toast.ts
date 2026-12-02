import { CombinedError } from '@urql/core';
import { m } from '#lib/paraglide/messages';
import { apiErrorMessageOf } from '#lib/api/errorCodes';

/** Failures something already showed the person, which the global mutation toast leaves alone. */
const shownErrors = new WeakSet<object>();

/**
 * Tells the global mutation toast (`mutationErrorToastExchange`) that this failure is taken care
 * of: shown inline, answered with a dialog, or toasted with a message of its own.
 */
export function markErrorShown(error: unknown) {
	if (typeof error === 'object' && error !== null) shownErrors.add(error);
}

export function wasErrorShown(error: unknown) {
	return typeof error === 'object' && error !== null && shownErrors.has(error);
}

/**
 * What a failure's toast says. A failed operation shows the message the API worded for the person
 * (`apiErrorMessageOf`), never its raw `message` ("[GraphQL] …", or an unexpected error's text not
 * meant for people). Errors the client throws itself carry translated text and show it.
 *
 * Asking for it counts as showing the failure, so the global mutation toast does not repeat it.
 */
export function errorToastMessage(error: unknown) {
	markErrorShown(error);
	if (error instanceof CombinedError) return apiErrorMessageOf(error) ?? m.genericToastError();
	return error instanceof Error && error.message ? error.message : m.genericToastError();
}

export const genericPromiseToastMessages = {
	loading: m.genericToastLoading(),
	success: m.genericToastSuccess(),
	error: errorToastMessage
};
