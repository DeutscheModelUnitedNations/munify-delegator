<script lang="ts" generics="Row">
	import { m } from '#lib/paraglide/messages';
	import { columnGroups, columnSets } from '../gridColumn';
	import type { GridState } from '../gridState.svelte';
	import SideDrawer from '../panels/SideDrawer.svelte';
	import ColumnPanelItem from './ColumnPanelItem.svelte';

	/**
	 * Which columns show and in which order: columns that come as a set (`visibilityGroup`, as a
	 * conference's function columns) switched on or off at once; the shown ones, in their order, to
	 * move up and down; then every other column by its heading, to switch on.
	 */
	interface Props {
		open: boolean;
		grid: GridState<Row>;
	}

	let { open = $bindable(), grid }: Props = $props();

	const shown = $derived(grid.visibleColumns);
	const shownIds = $derived(new Set(shown.map((column) => column.id)));
	const hidden = $derived(
		columnGroups({
			columns: grid.columns.filter((column) => !shownIds.has(column.id)),
			fallback: m.dataGridOtherColumns()
		})
	);
	const firstMovable = $derived(grid.pinned.length);
	const sets = $derived(
		columnSets({ columns: grid.columns, fallback: m.dataGridOtherColumns() }).map((set) => {
			const visible = set.columns.filter((column) => shownIds.has(column.id)).length;
			return { ...set, all: visible === set.columns.length, some: visible > 0 };
		})
	);
</script>

<SideDrawer bind:open title={m.columns()} icon="ph-columns">
	{#if sets.length > 0}
		<section>
			<h3 class="text-base-content/70 mb-1 text-sm font-semibold">{m.dataGridColumnSets()}</h3>
			<ul class="divide-base-300 divide-y">
				{#each sets as set (set.key)}
					<li class="py-1">
						<label class="flex cursor-pointer items-center gap-3">
							<input
								type="checkbox"
								class="toggle toggle-primary toggle-sm"
								checked={set.all}
								{@attach (node: HTMLInputElement) => {
									node.indeterminate = set.some && !set.all;
								}}
								data-testid="column-set-{set.key}"
								onchange={(event) =>
									grid.setGroupVisible({ group: set.key, visible: event.currentTarget.checked })}
							/>
							<span class="flex flex-col">
								<span>{set.title}</span>
								<span class="text-base-content/60 text-xs">
									{m.dataGridColumnSetCount({ count: set.columns.length })}
								</span>
							</span>
						</label>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
	<section>
		<h3 class="text-base-content/70 mb-1 text-sm font-semibold">{m.dataGridShownColumns()}</h3>
		<ul class="divide-base-300 divide-y">
			{#each shown as column, index (column.id)}
				<ColumnPanelItem
					{column}
					visible
					canMoveUp={index > firstMovable}
					canMoveDown={index < shown.length - 1}
					ontoggle={(visible) => grid.setVisible({ id: column.id, visible })}
					onmove={(delta) => grid.moveColumn({ id: column.id, delta })}
				/>
			{/each}
		</ul>
	</section>
	{#each hidden as group (group.title)}
		<section>
			<h3 class="text-base-content/70 mb-1 text-sm font-semibold">{group.title}</h3>
			<ul class="divide-base-300 divide-y">
				{#each group.columns as column (column.id)}
					<ColumnPanelItem
						{column}
						visible={false}
						canMoveUp={false}
						canMoveDown={false}
						ontoggle={(visible) => grid.setVisible({ id: column.id, visible })}
						onmove={() => {}}
					/>
				{/each}
			</ul>
		</section>
	{/each}
	{#snippet footer()}
		<button class="btn btn-ghost btn-sm" onclick={() => grid.resetSizes()}>
			<i aria-hidden="true" class="ph-duotone ph-arrows-left-right"></i>
			{m.dataGridResetWidths()}
		</button>
		<button class="btn btn-primary btn-sm ml-auto" onclick={() => (open = false)}>
			{m.done()}
		</button>
	{/snippet}
</SideDrawer>
