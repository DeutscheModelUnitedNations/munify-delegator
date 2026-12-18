<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getBoardSearch } from './boardSearch.svelte';
	import SearchField from './SearchField.svelte';

	/** The search over the whole board, under the tabs: it narrows the pool, the roles and the size tabs down. */
	const search = getBoardSearch();
</script>

<div data-tour="team.assignment.search">
	<SearchField
		value={search.typed}
		placeholder={m.assignmentBoardSearch()}
		label={m.assignmentBoardSearchLabel()}
		searching={search.settling}
		onInput={(value) => (search.typed = value)}
		onClear={() => search.clear()}
	/>
</div>
