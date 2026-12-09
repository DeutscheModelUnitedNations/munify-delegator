import formatNames from '#lib/helpers/formatNames';
import { unreadableOf, type PersonPages } from '#lib/paperScan/intake/people';
import type { KeptPage } from '#lib/paperScan/intake/takePage';

/** A person's line of a batch's report: what became of their pages. */
export type PersonResult = {
	userId: string;
	name: string;
	pages: number;
	/** How many of their pages had no readable fields. */
	unreadable: number;
	/** Not registered in this conference (a test print): what was read is shown, nothing saved. */
	missing: boolean;
	/** How many of their pages were stored, took the place of an earlier scan, or were there already. */
	stored: number;
	replaced: number;
	known: number;
	error?: string;
};

/** The report with a person's line of one more file: their pages add up. */
export function withResult({
	people,
	result
}: {
	people: readonly PersonResult[];
	result: PersonResult;
}): PersonResult[] {
	const before = people.find(({ userId }) => userId === result.userId);
	if (!before) return [...people, result];
	const merged = {
		...result,
		pages: before.pages + result.pages,
		unreadable: before.unreadable + result.unreadable,
		stored: before.stored + result.stored,
		replaced: before.replaced + result.replaced,
		known: before.known + result.known,
		error: result.error ?? before.error
	};
	return people.map((person) => (person === before ? merged : person));
}

/** The person the pages are of, as stored. */
interface StoredPerson {
	user: { givenName?: string | null; familyName?: string | null };
}

const nameOf = ({ user }: StoredPerson) =>
	formatNames({
		givenName: user.givenName ?? undefined,
		familyName: user.familyName ?? undefined
	});

/** How many pages became what, and why the first that failed did. */
function outcomesOf(kept: readonly KeptPage[]) {
	const count = (outcome: KeptPage['outcome']) =>
		kept.filter((page) => page.outcome === outcome).length;
	const [error] = kept.flatMap((page) => (page.outcome === 'failed' ? [page.error] : []));
	return {
		stored: count('stored'),
		replaced: count('replaced'),
		// the earlier scan of a page that says something else stays as well
		known: count('known') + count('differs'),
		error
	};
}

/** A person's line: their pages (`row` is their stored row, none if not registered) and what became of each (`kept`). */
export function personReport({
	person,
	row,
	kept
}: {
	person: PersonPages;
	row: StoredPerson | undefined;
	kept: readonly KeptPage[];
}): PersonResult {
	const outcomes = outcomesOf(kept);
	return {
		userId: person.userId,
		name: row ? nameOf(row) : person.userId,
		pages: person.pages.length,
		unreadable: unreadableOf(person).length,
		missing: !row,
		...outcomes
	};
}

/** Asks for each person once: what they had before their first page, which the report compares with. */
export function oncePerPerson<T>(ask: (who: { userId: string }) => Promise<T>) {
	const answers = new Map<string, Promise<T>>();
	return (who: { userId: string }) => {
		const answer = answers.get(who.userId) ?? ask(who);
		answers.set(who.userId, answer);
		return answer;
	};
}
