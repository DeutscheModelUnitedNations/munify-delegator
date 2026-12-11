<script lang="ts">
	import { untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import DataGrid from '#lib/components/dataGrid/DataGrid.svelte';
	import { m } from '#lib/paraglide/messages';
	import { schoolColumns } from './columns';
	import { schoolsSource } from './schoolsSource';
	import SchoolSuggestions from './SchoolSuggestions.svelte';
	import MergeSelection from './MergeSelection.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	// Read once: the team shell keys each page by its pathname, so this instance never changes
	// conference.
	const conferenceId = untrack(() => params.conferenceId);

	const columns = schoolColumns();
	const source = schoolsSource(conferenceId);
</script>

<div class="flex flex-col gap-4">
	<div class="flex flex-col gap-1">
		<h2 class="text-2xl font-bold">{m.schools()}</h2>
		<p class="text-base-content/70 max-w-prose text-sm">{m.schoolsPageDescription()}</p>
	</div>

	<!-- the suggestions are fetched on their own, so the table does not wait for them -->
	<svelte:boundary>
		<SchoolSuggestions {conferenceId} />
		{#snippet pending()}{/snippet}
	</svelte:boundary>

	<DataGrid
		{columns}
		{source}
		rowId={(row) => row.id}
		base={{ sorting: [{ id: 'participants', desc: true }], pageSize: 50 }}
		views={{ table: 'schools', conferenceId }}
		label={m.schools()}
		exportName="schools"
		selectable
		onRowClick={(row) => goto(resolve(`dashboard/${conferenceId}/team/schools/${row.id}`))}
	>
		{#snippet selectionActions(grid)}
			<MergeSelection {grid} />
		{/snippet}
	</DataGrid>
</div>
