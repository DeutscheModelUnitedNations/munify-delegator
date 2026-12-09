import { z } from 'zod';
import { m } from '#lib/paraglide/messages';

/**
 * The label of the button that signs an application document in the app, set per conference
 * (`conference.signButtonLabel`); empty, the translated "Verbindlich unterschreiben" stands there.
 */

/** How long a label may be: it has to fit on one button. */
export const SIGN_BUTTON_LABEL_MAX_LENGTH = 60;

/** A label as the team types it; empty means the default. */
export const signButtonLabelSchema = z
	.string()
	.trim()
	.max(SIGN_BUTTON_LABEL_MAX_LENGTH, {
		error: () => m.signButtonLabelTooLong({ max: SIGN_BUTTON_LABEL_MAX_LENGTH })
	});

/** What the column keeps of a label: `null` for an empty one, `undefined` (left alone) stays. */
export function storedSignButtonLabel(label: string | null | undefined) {
	if (label === undefined) return undefined;
	const trimmed = label?.trim();
	return trimmed ? trimmed : null;
}

/** The button's label: the conference's own, or the translated default. */
export function signButtonLabelOf(stored: string | null | undefined) {
	return storedSignButtonLabel(stored) ?? m.documentSignBinding();
}
