<script lang="ts">
	import { regionalGroups } from '#lib/helpers/seatPlanning/unMembers';
	import { translateRegionalGroup } from '#lib/utils/enumTranslations';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import NationFilters from './NationFilters.svelte';
	import RegionTable from './RegionTable.svelte';
	import SectionHeading from './SectionHeading.svelte';
	import {
		filterNations,
		groupByRegion,
		isFiltered,
		NO_SEAT_FILTER,
		type NationSeatRow,
		type SeatFilter
	} from './seatFilters';
	import type { ConferenceSeats } from './conferenceSeats';

	interface Props {
		committees: ConferenceSeats['committees'];
		nations: NationSeatRow[];
	}

	let { committees, nations }: Props = $props();

	let filter = $state<SeatFilter>({ ...NO_SEAT_FILTER });

	const columns = $derived(
		committees.map((committee) => ({
			id: committee.id,
			abbreviation: committee.abbreviation,
			name: committee.name
		}))
	);
	const regions = $derived(
		regionalGroups.filter((region) => nations.some((nation) => nation.region === region))
	);
	const largest = $derived(Math.max(...nations.map((nation) => nation.total)));
	const sizes = $derived(Array.from({ length: Math.min(largest, 8) }, (_, index) => index + 1));
	const matching = $derived(filterNations({ rows: nations, filter }));
	const groups = $derived(groupByRegion({ rows: matching, locale: getLocale() }));
</script>

<section aria-labelledby="nations" class="flex flex-col gap-5">
	<SectionHeading id="nations" title={m.nations()} />
	<p class="max-w-prose">{m.seatOverviewNationsHint()}</p>

	<NationFilters bind:filter {sizes} {regions} committees={columns} />

	<div class="flex flex-wrap items-center justify-between gap-3">
		<p class="text-lg font-bold" aria-live="polite">
			{m.seatOverviewResultCount({ count: matching.length, total: nations.length })}
		</p>
		{#if isFiltered(filter)}
			<button
				type="button"
				class="btn btn-ghost btn-sm"
				onclick={() => (filter = { ...NO_SEAT_FILTER })}
			>
				<i aria-hidden="true" class="ph-duotone ph-x"></i>
				{m.seatOverviewResetFilters()}
			</button>
		{/if}
	</div>

	{#if groups.length === 0}
		<div class="bg-base-200 flex flex-col gap-2 p-6">
			<h3 class="font-bold">{m.seatOverviewNoMatch()}</h3>
			<p class="text-base-content/70">{m.seatOverviewNoMatchHint()}</p>
		</div>
	{/if}

	{#each groups as group (group.region)}
		<RegionTable
			title={group.region
				? translateRegionalGroup({ group: group.region })
				: m.seatOverviewOtherNations()}
			rows={group.rows}
			committees={columns}
			chosen={filter.committeeIds}
		/>
	{/each}
</section>
