<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { GridState } from '#lib/components/dataGrid/gridState.svelte';
	import type { SchoolRow } from '#lib/dataGrid/tables/schools';
	import { mergeSchools, mergeTargetOf } from './mergeSchools';

	/** Merges the schools selected in the table, or renames a single one. */
	interface Props {
		grid: GridState<SchoolRow>;
	}

	let { grid }: Props = $props();

	const selected = $derived(grid.selectedRows);
	const target = $derived(mergeTargetOf(selected));

	// The target's name until someone types another
	let typed = $state<string>();
	const name = $derived(typed ?? target?.name ?? '');
	const unchanged = $derived(selected.length === 1 && name.trim() === target?.name);

	let merging = $state(false);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!target || !name.trim() || unchanged || merging) return;
		merging = true;
		const merged = await mergeSchools({
			targetId: target.id,
			sourceIds: selected.map((school) => school.id),
			name: name.trim()
		});
		merging = false;
		if (merged) {
			typed = undefined;
			grid.clearSelection();
		}
	}
</script>

<form class="flex min-w-0 flex-1 flex-wrap items-center gap-2" onsubmit={submit}>
	<input
		type="text"
		class="input input-sm min-w-48 flex-1"
		bind:value={() => name, (value) => (typed = value)}
		placeholder={m.schoolMergeNewNamePlaceholder()}
		aria-label={m.schoolMergeNewName()}
	/>
	<button
		type="submit"
		class="btn btn-primary btn-sm"
		disabled={merging || !name.trim() || unchanged}
	>
		{#if merging}
			<span class="loading loading-spinner loading-xs"></span>
		{:else}
			<i aria-hidden="true" class="ph-duotone ph-git-merge"></i>
		{/if}
		{selected.length === 1 ? m.schoolMergeRenameOne() : m.schoolMergeMany()}
	</button>
</form>
