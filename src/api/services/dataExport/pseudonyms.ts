/**
 * Other people in a person's export. Art. 15(4) GDPR: the copy must not reveal others' data, so
 * an id of anybody else - a reviewer, a co-member, the team member who wrote a note - becomes a
 * stable pseudonym ("Reviewer 2"): the same person reads the same everywhere in one export, and
 * nothing links it to their account.
 */

/** Who the other person is to them, which the pseudonym says. */
export type PseudonymRole = 'person' | 'team' | 'reviewer';

/** Hands out the pseudonyms of one export. `label` words a role and number in its language. */
export function createPseudonyms({
	ownIds,
	label
}: {
	ownIds: ReadonlySet<string>;
	label: (role: PseudonymRole, number: number) => string;
}) {
	const given = new Map<string, string>();
	const counts = new Map<PseudonymRole, number>();

	return {
		/**
		 * The value of a pseudonymised column: the person's own ids and empty values as they are,
		 * anything else as the pseudonym of `role`. One id keeps the pseudonym it got first.
		 */
		of(value: unknown, role: PseudonymRole): unknown {
			if (value === null || value === undefined) return value;
			const id = String(value);
			if (ownIds.has(id)) return value;
			const known = given.get(id);
			if (known) return known;
			const number = (counts.get(role) ?? 0) + 1;
			counts.set(role, number);
			const pseudonym = label(role, number);
			given.set(id, pseudonym);
			return pseudonym;
		}
	};
}

export type Pseudonyms = ReturnType<typeof createPseudonyms>;
