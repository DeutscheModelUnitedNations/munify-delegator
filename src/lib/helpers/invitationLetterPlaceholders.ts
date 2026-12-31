/**
 * What a conference's own invitation letter text may use (`docs/architecture/invitation-letters.md`),
 * filled from its data like the generated text. The dialog lists them, the API fills them.
 */
export const LETTER_PLACEHOLDERS = [
	'conference',
	'longTitle',
	'place',
	'start',
	'end',
	'participants',
	'minAge',
	'maxAge',
	'committees',
	'roles',
	'website',
	'organisation'
] as const;
export type LetterPlaceholder = (typeof LETTER_PLACEHOLDERS)[number];
