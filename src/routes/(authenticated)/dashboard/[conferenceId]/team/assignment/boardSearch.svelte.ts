import { createContext } from 'svelte';
import { createPoolSearch } from './poolPages.svelte';
import { fetchSearchMatches } from './board';
import { joinMatches, type SearchMatches } from './searchMatches';
import { toastError } from './toastError';

type BoardSearch = ReturnType<typeof createPoolSearch>;

const [getBoardSearch, setBoardSearch] = createContext<BoardSearch>();

/**
 * The search over the whole board (pool, roles, size tabs), kept by the assignment layout so it
 * stays while the team switches between the delegations and the single participants tab. Call it
 * once, while the layout is created.
 */
export function provideBoardSearch() {
	return setBoardSearch(createPoolSearch());
}

export { getBoardSearch };

/** What the board's search is asked about the applications the roles hold. */
interface SeatedQuery {
	conferenceId: string;
	term: string;
	/** The applications holding a role or touched by the draft */
	delegationIds: readonly string[];
	singleParticipantIds: readonly string[];
}

/**
 * What the board's search finds, as far as the board has loaded it: the matches among the
 * applications the roles hold, asked for again when the term or those change, and the rows on the
 * pool's pages (`pages`), which the backend searched. Loaded imperatively like the pool, for the
 * same reason (see `createPoolPages`). Call it while a component is created.
 */
export function createSearchMatches({
	query,
	pages
}: {
	query: () => SeatedQuery;
	pages: () => readonly (readonly { id: string }[])[];
}) {
	const keyOf = (q: SeatedQuery) =>
		`${q.term}|${q.delegationIds.join()}|${q.singleParticipantIds.join()}`;
	let seated = $state.raw<{ term: string; matches: SearchMatches } | undefined>();
	$effect(() => {
		const q = query();
		const key = keyOf(q);
		if (!q.term) return;
		fetchSearchMatches(q)
			.then((matches) => {
				if (keyOf(query()) === key) seated = { term: q.term, matches };
			})
			.catch(toastError);
	});
	const matches = $derived.by(() => {
		const { term } = query();
		return term && seated?.term === term
			? joinMatches({ pages: pages(), seated: seated.matches })
			: undefined;
	});
	return {
		/** Undefined without a search, and while it is still finding out */
		get matches() {
			return matches;
		}
	};
}
