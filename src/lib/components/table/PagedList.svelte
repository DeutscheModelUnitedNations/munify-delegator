<!--
	@component
	A list or plain table shown a page at a time, with the data grid's pager (`GridPagination`)
	under it. `count` is the list's count query and says how many pages there are, `page` its live
	query for one of them; both are called in a `$derived`, so what they read (a search, a filter)
	is followed. `children` gets the page's rows, `empty` shows while there are none at all.

	For a table to search, filter, sort or group, take the `DataGrid` with a `createServerSource`: it
	pages and counts by itself.
-->
<script lang="ts" generics="Row">
	import type { Snippet } from 'svelte';
	import { liveCount } from '#lib/api/liveCount';
	import type { PageArgs } from '#lib/api/allRows';
	import GridPagination from '#lib/components/dataGrid/table/GridPagination.svelte';
	import { currentPage } from '#lib/dataGrid/pagination';

	interface Props {
		count: () => PromiseLike<unknown>;
		page: (args: PageArgs) => Promise<{ slice(): Row[] }>;
		/** Rows per page at first; the reader may pick another size */
		pageSize?: number;
		/** What the list is narrowed by: another value starts at the first page again */
		filter?: string;
		children: Snippet<[Row[]]>;
		empty?: Snippet;
	}

	let {
		count,
		page,
		pageSize: initialPageSize = 50,
		filter = '',
		children,
		empty
	}: Props = $props();

	let pickedSize = $state<number>();
	const pageSize = $derived(pickedSize ?? initialPageSize);
	/** The page asked for, and the filter it was asked under */
	let wanted = $state({ index: 0, filter: '' });

	const counted = $derived(await liveCount(count()));
	const total = $derived(counted.current);
	const pageIndex = $derived(
		currentPage({ wanted: wanted.filter === filter ? wanted.index : 0, total, pageSize })
	);
	const live = $derived(await page({ limit: pageSize, offset: pageIndex * pageSize }));
	const rows = $derived(live.slice());

	const goTo = (index: number) => (wanted = { index, filter });

	function resize(size: number) {
		pickedSize = size;
		goTo(0);
	}
</script>

{#if rows.length === 0}
	{@render empty?.()}
{:else}
	{@render children(rows)}
{/if}
{#if total > Math.min(pageSize, initialPageSize)}
	<GridPagination
		{pageIndex}
		{pageSize}
		{total}
		shown={rows.length}
		onpage={goTo}
		onpagesize={resize}
	/>
{/if}
