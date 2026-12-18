import { m } from '#lib/paraglide/messages';

/**
 * The letters the team writes for people of a conference (`docs/architecture/invitation-letters.md`),
 * each for one person or a group: an invitation for a visa, a confirmation of the registration
 * (mostly for scholarships), a request to the school's head to excuse students from class.
 */
export const LETTER_KINDS = [
	'INVITATION',
	'REGISTRATION_CONFIRMATION',
	'EXEMPTION_REQUEST'
] as const;
export type LetterKind = (typeof LETTER_KINDS)[number];

const LABELS: Record<LetterKind, () => string> = {
	INVITATION: m.letterKindInvitation,
	REGISTRATION_CONFIRMATION: m.letterKindRegistrationConfirmation,
	EXEMPTION_REQUEST: m.letterKindExemptionRequest
};

/** The kind's name, as the dialog and the public check show it. */
export const letterKindLabel = (kind: LetterKind) => LABELS[kind]();

const INTROS: Record<LetterKind, () => string> = {
	INVITATION: m.letterIntroInvitation,
	REGISTRATION_CONFIRMATION: m.letterIntroRegistrationConfirmation,
	EXEMPTION_REQUEST: m.letterIntroExemptionRequest
};

/** What a letter of the kind is for, as the dialog explains it. */
export const letterKindIntro = (kind: LetterKind) => INTROS[kind]();

/** The kind's Phosphor icon, without its prefix. */
export const LETTER_KIND_ICONS: Record<LetterKind, string> = {
	INVITATION: 'airplane-tilt',
	REGISTRATION_CONFIRMATION: 'seal-check',
	EXEMPTION_REQUEST: 'chalkboard-teacher'
};
