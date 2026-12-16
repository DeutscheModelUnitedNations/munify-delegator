import { m } from '#lib/paraglide/messages';

type Nullable<T> = T | null | undefined;

interface LinkedAccount {
	givenName: string;
	familyName: string;
	globalNotes?: Nullable<string>;
}

/**
 * What a query selects of a person to know the care notes that apply to them: their own, and
 * those on accounts confirmed to be the same person (`possibleDuplicate`, status `CONFIRMED`).
 * Select it with `confirmedLinkedAccounts`.
 */
export interface WithLinkedAccounts {
	globalNotes?: Nullable<string>;
	duplicatesAsUser?: readonly { candidate: LinkedAccount }[];
	duplicatesAsCandidate?: readonly { user: LinkedAccount }[];
}

const accountFields = { givenName: true, familyName: true, globalNotes: true } as const;

/** The selection that brings a person's confirmed linked accounts along. */
export const confirmedLinkedAccounts = {
	duplicatesAsUser: { __args: { where: { status: 'CONFIRMED' } }, candidate: accountFields },
	duplicatesAsCandidate: { __args: { where: { status: 'CONFIRMED' } }, user: accountFields }
} as const;

/** The accounts confirmed to be the same person, from either side of their pairs. */
function linkedAccounts(person: WithLinkedAccounts) {
	return [
		...(person.duplicatesAsUser ?? []).map((pair) => pair.candidate),
		...(person.duplicatesAsCandidate ?? []).map((pair) => pair.user)
	];
}

/**
 * The names of the person's other accounts, confirmed to be them; empty for readers who may not
 * see the pairs (anyone but the care team).
 */
export function linkedAccountNames(person: WithLinkedAccounts) {
	return linkedAccounts(person).map((account) => `${account.givenName} ${account.familyName}`);
}

/** The notes on the accounts confirmed to be the same person, with whose account carries them. */
export function linkedAccountNotes(person: WithLinkedAccounts) {
	return linkedAccounts(person).flatMap((account) => {
		const note = account.globalNotes?.trim();
		return note ? [{ name: `${account.givenName} ${account.familyName}`, note }] : [];
	});
}

/**
 * Everything the care team has noted about the person, as one text: their own note, then those of
 * their linked accounts. Undefined when there is none.
 */
export function careNotesOf(person: WithLinkedAccounts): string | undefined {
	const own = person.globalNotes?.trim();
	const parts = [
		...(own ? [own] : []),
		...linkedAccountNotes(person).map(
			(linked) => `${m.linkedAccountNote({ name: linked.name })}\n${linked.note}`
		)
	];
	return parts.length > 0 ? parts.join('\n\n') : undefined;
}

/**
 * The care notes of several people (a delegation on the board), each under their name, or the one
 * person's notes as they are (`careNotesOf`). Undefined when nobody has any.
 */
export function careNotesOfPeople(
	people: readonly (WithLinkedAccounts & { givenName: string; familyName: string })[]
): string | undefined {
	const noted = people.flatMap((person) => {
		const note = careNotesOf(person);
		return note ? [{ name: `${person.givenName} ${person.familyName}`, note }] : [];
	});
	if (noted.length === 0) return undefined;
	if (people.length === 1) return noted[0].note;
	return noted.map(({ name, note }) => `${name}:\n${note}`).join('\n\n');
}
