<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { ResolvedPathname } from '$app/types';
	import RoleFlag from '#lib/components/RoleFlag.svelte';
	import type { PapertypeEnum } from '#lib/api/rumbleClient/client';
	import { paperEntityName, type PaperDelegationRole } from './paperDisplay';
	import PaperMatrixCell from './PaperMatrixCell.svelte';
	import { matrixRows } from './paperMatrixRows';

	interface Paper {
		id: string;
		type: PapertypeEnum;
		firstSubmittedAt: Date | null;
		delegation: {
			id: string;
			assignedRole: PaperDelegationRole | null;
		};
	}

	/**
	 * Delegations (rows) against agenda items (columns). A cell holds that delegation's papers on
	 * the topic, each a link to the paper; delegations without any paper in `columns` get no row.
	 * While `loading`, the topics are known but not their papers: placeholder rows stand in.
	 */
	interface Props {
		columns: { id: string; title: string; papers: Paper[] }[];
		loading?: boolean;
		/** Where a paper leads; already passed through `resolve()`. */
		paperHref: (paperId: string) => ResolvedPathname;
	}

	let { columns, loading = false, paperHref }: Props = $props();

	/** Placeholder rows while the papers load; the widths vary so they read as names. */
	const PLACEHOLDER_ROWS = ['w-24', 'w-32', 'w-20', 'w-28'];

	const nameOf = ({ delegation }: Paper) => paperEntityName(delegation) ?? '';

	const rows = $derived(matrixRows<Paper['delegation'], Paper>({ columns, nameOf }));
</script>

<div class="overflow-x-auto" aria-busy={loading}>
	<table class="table table-sm">
		<thead>
			<tr class="text-xs align-bottom">
				<th class="sticky left-0 z-10 bg-base-100 min-w-32 sm:min-w-44">{m.country()}</th>
				{#each columns as column (column.id)}
					<th class="min-w-32 max-w-56 text-center whitespace-normal" title={column.title}>
						<span class="line-clamp-3">{column.title}</span>
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#if loading}
				{#each PLACEHOLDER_ROWS as nameWidth (nameWidth)}
					<tr aria-hidden="true" data-testid="paper-row-placeholder">
						<th class="sticky left-0 z-10 bg-base-100 font-normal">
							<div class="flex items-center gap-2">
								<span class="skeleton h-4 w-6"></span>
								<span class="skeleton h-4 {nameWidth} max-w-24 sm:max-w-36"></span>
							</div>
						</th>
						{#each columns as column (column.id)}
							<td><span class="skeleton mx-auto block h-5 w-8"></span></td>
						{/each}
					</tr>
				{/each}
			{:else if rows.length === 0}
				<tr>
					<td colspan={columns.length + 1} class="text-center text-base-content/60 py-4">
						{m.noPapersSubmittedYet()}
					</td>
				</tr>
			{/if}
			{#each rows as row (row.delegation.id)}
				<tr class="hover:bg-base-200/50">
					<th class="sticky left-0 z-10 bg-base-100 font-normal">
						<div class="flex items-center gap-2">
							<RoleFlag role={row.delegation.assignedRole} />
							<span class="truncate max-w-24 sm:max-w-36" title={row.name}>{row.name}</span>
						</div>
					</th>
					{#each columns as column (column.id)}
						{@const papers = row.cells.get(column.id) ?? []}
						<td class="text-center">
							<PaperMatrixCell {papers} {paperHref} />
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
</div>
