<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import { unifiedFilter, type StatsFilterOption } from '../stats.svelte';
	import { roleSplitLabels } from './chartData';

	let { conferenceId }: { conferenceId: string } = $props();

	let { getFilter, setFilter } = unifiedFilter();

	// The figures come from materialized views the server recomputes every few minutes, so they
	// lag behind the data; say by how much.
	const [stats, conference] = $derived(
		await Promise.all([
			client.query.getConferenceStatistics({
				__args: { conferenceId },
				refreshedAt: true
			}),
			client.liveQuery.conference({ __args: { id: conferenceId }, assignmentReleased: true })
		])
	);
	const labels = $derived(roleSplitLabels(conference.assignmentReleased));
	const refreshedAt = $derived(
		stats.refreshedAt?.toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit' })
	);

	const filterOptions: { value: StatsFilterOption; label: string }[] = $derived([
		{ value: 'all', label: m.statsFilterAll() },
		{ value: 'applied', label: m.statsFilterApplied() },
		{ value: 'notApplied', label: m.statsFilterNotApplied() },
		{ value: 'appliedWithRole', label: labels.withRole },
		{ value: 'appliedWithoutRole', label: labels.withoutRole }
	]);
</script>

<div class="flex flex-col gap-1" data-tour="team.stats.filter">
	<label for="stats-filter" class="flex items-center gap-1.5 text-xs font-semibold">
		<i aria-hidden="true" class="ph-duotone ph-funnel text-base-content/70"></i>
		{m.statsFilter()}
	</label>
	<select
		id="stats-filter"
		class="select select-bordered select-sm bg-base-100 w-56"
		onchange={(e) => setFilter(e.currentTarget.value as StatsFilterOption)}
	>
		{#each filterOptions as option (option.value)}
			<option value={option.value} selected={getFilter() === option.value}>
				{option.label}
			</option>
		{/each}
	</select>
	{#if refreshedAt}
		<p class="text-base-content/60 text-xs">{m.statsRefreshedAt({ time: refreshedAt })}</p>
	{/if}
</div>
