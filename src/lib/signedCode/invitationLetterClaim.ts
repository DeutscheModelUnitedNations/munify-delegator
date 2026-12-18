/**
 * What an invitation letter's signed code states (`docs/architecture/invitation-letters.md`), so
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
};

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

/** The letter a decoded payload states, or `null` when it is not one. */
export function readLetterClaim(map: Map<unknown, unknown>): InvitationLetterClaim | null {
	const [t, s, e, r, g, p] = ['t', 's', 'e', 'r', 'g', 'p'].map((key) => map.get(key));
	if (!isText(t) || !isWhole(s) || !isWhole(e) || !isText(r) || !isText(g)) return null;
	if (!Array.isArray(p) || p.length > MAX_LETTER_PEOPLE) return null;
	const people = p.map(personOf);
	if (people.some((person) => person === null)) return null;
	return { t, s, e, r, g, p: people.filter((person) => person !== null) };
}
