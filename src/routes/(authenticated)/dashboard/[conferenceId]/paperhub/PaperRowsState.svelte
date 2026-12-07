<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/**
	 * What a paper table's body shows instead of rows: placeholder rows while its papers load, one
	 * per entry of `placeholders`, or a note when there are none. Renders nothing once rows exist.
	 */
	interface Props {
		papers: readonly unknown[] | undefined;
		/** Per placeholder row, the skeleton class of each cell (`null` leaves a cell empty) */
		placeholders: readonly (readonly (string | null)[])[];
	}

	let { papers, placeholders }: Props = $props();

	const columnCount = $derived(placeholders[0]?.length ?? 1);
</script>

{#if papers === undefined}
	{#each placeholders as cells, row (row)}
		<tr aria-hidden="true" data-testid="paper-row-placeholder">
			{#each cells as cell, column (column)}
				<td>
					{#if cell}<span class="skeleton block max-w-full {cell}"></span>{/if}
				</td>
			{/each}
		</tr>
	{/each}
{:else if papers.length === 0}
	<tr>
		<td colspan={columnCount} class="text-center text-base-content/60 py-4">
			{m.noPapersSubmittedYet()}
		</td>
	</tr>
{/if}
