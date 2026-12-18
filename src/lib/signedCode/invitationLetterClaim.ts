import type { LetterKind } from '#lib/helpers/letterKinds';

/**
 * What a letter's signed code states (`docs/architecture/invitation-letters.md`), so
 * the public check shows the letter's content without anything stored. The keys are a letter each:
 * every byte ends up in the QR code.
 */
export type InvitationLetterClaim = {
	/** The conference's long title, or its title */
	t: string;
	/** Start and end of the conference, ms since the epoch, 0 when unset */
	s: number;
	e: number;
	/** The recipient's name */
	r: string;
	/** The signer's name */
	g: string;
	/** Everyone the letter names: their name, and their birthday as days since the epoch if known */
	p: InvitationLetterPerson[];
	/** The kind of letter (`LETTER_KIND_CODES`); left out for an invitation, as before it existed */
	d?: string;
};

/** Each kind of letter as the code writes it, a letter each; an invitation writes none. */
const LETTER_KIND_CODES: Record<Exclude<LetterKind, 'INVITATION'>, string> = {
	REGISTRATION_CONFIRMATION: 'c',
	EXEMPTION_REQUEST: 'x'
};

/** The `d` claim of a letter of `kind`. */
export const letterKindClaim = (kind: LetterKind) =>
	kind === 'INVITATION' ? {} : { d: LETTER_KIND_CODES[kind] };

/** The kind of letter a claim states; undefined for a code we never wrote. */
export function letterKindOf(claim: InvitationLetterClaim): LetterKind | undefined {
	if (claim.d === undefined) return 'INVITATION';
	if (claim.d === LETTER_KIND_CODES.REGISTRATION_CONFIRMATION) return 'REGISTRATION_CONFIRMATION';
	if (claim.d === LETTER_KIND_CODES.EXEMPTION_REQUEST) return 'EXEMPTION_REQUEST';
	return undefined;
}

export type InvitationLetterPerson = [name: string] | [name: string, birthdayDay: number];

/** The most people one letter names: more, with long names, would not fit its QR code. */
export const MAX_LETTER_PEOPLE = 40;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** A calendar day (UTC midnight, as the `Date` scalar keeps it) as a whole day number. */
export const dayNumber = (day: Date) => Math.floor(day.getTime() / MS_PER_DAY);
export const dayOfNumber = (day: number) => new Date(day * MS_PER_DAY);

const isText = (value: unknown): value is string => typeof value === 'string';
const isWhole = (value: unknown): value is number => Number.isSafeInteger(value);

function personOf(value: unknown): InvitationLetterPerson | null {
	if (!Array.isArray(value) || !isText(value[0])) return null;
	if (value.length === 1) return [value[0]];
	return value.length === 2 && isWhole(value[1]) ? [value[0], value[1]] : null;
}

/** The conference, dates and names a letter states, or `null` when one is missing. */
function headOf(map: Map<unknown, unknown>) {
	const [t, s, e, r, g] = ['t', 's', 'e', 'r', 'g'].map((key) => map.get(key));
	const valid = isText(t) && isWhole(s) && isWhole(e) && isText(r) && isText(g);
	return valid ? { t, s, e, r, g } : null;
}

/** The people a letter names, or `null` when they are not names with a day or too many. */
function peopleOf(value: unknown): InvitationLetterPerson[] | null {
	if (!Array.isArray(value) || value.length > MAX_LETTER_PEOPLE) return null;
	const people: InvitationLetterPerson[] = [];
	for (const entry of value) {
		const person = personOf(entry);
		if (!person) return null;
		people.push(person);
	}
	return people;
}

/** The letter a decoded payload states, or `null` when it is not one. */
export function readLetterClaim(map: Map<unknown, unknown>): InvitationLetterClaim | null {
	const head = headOf(map);
	const p = peopleOf(map.get('p'));
	const d = map.get('d');
	if (!head || !p || (d !== undefined && !isText(d))) return null;
	return d === undefined ? { ...head, p } : { ...head, p, d };
}
