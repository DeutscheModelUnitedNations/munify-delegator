<script lang="ts">
	import type { RegionalGroup } from '#lib/helpers/seatPlanning/unMembers';
	import { translateRegionalGroup } from '#lib/utils/enumTranslations';
	import { m } from '#lib/paraglide/messages';
	import SeatFilterToggles from './SeatFilterToggles.svelte';
	import { toggleCommittee, toggleRegion, type SeatFilter } from './seatFilters';

	interface Props {
		filter: SeatFilter;
		/** Delegation sizes to offer besides "any" */
		sizes: number[];
		regions: RegionalGroup[];
		committees: { id: string; abbreviation: string; name: string }[];
	}

	let { filter = $bindable(), sizes, regions, committees }: Props = $props();

	const sizeToggles = $derived(
		[0, ...sizes].map((size) => ({
			key: String(size),
			label: size === 0 ? m.seatOverviewAnySize() : String(size),
			pressed: filter.delegationSize === size,
			onToggle: () => (filter.delegationSize = size)
		}))
	);
	const regionToggles = $derived(
		regions.map((region) => ({
			key: region,
			label: translateRegionalGroup({ group: region, short: true }),
			pressed: !filter.hiddenRegions.includes(region),
			onToggle: () =>
				(filter.hiddenRegions = toggleRegion({ hidden: filter.hiddenRegions, region }))
		}))
	);
	const committeeToggles = $derived([
		{
			key: '',
			label: m.seatOverviewAllCommittees(),
			pressed: filter.committeeIds.length === 0,
			onToggle: () => (filter.committeeIds = [])
		},
		...committees.map((committee) => ({
			key: committee.id,
			label: committee.abbreviation,
			longLabel: committee.name,
			pressed: filter.committeeIds.includes(committee.id),
			onToggle: () =>
				(filter.committeeIds = toggleCommittee({ chosen: filter.committeeIds, id: committee.id }))
		}))
	]);
</script>

<div class="border-base-300 flex flex-col gap-5 border p-5">
	<div class="flex flex-wrap gap-5">
		<label class="flex min-w-60 flex-1 flex-col gap-2">
			<span class="font-bold">{m.seatOverviewSearchNation()}</span>
			<input type="search" class="input w-full" bind:value={filter.query} />
		</label>
		<SeatFilterToggles legend={m.seatOverviewDelegationSize()} toggles={sizeToggles} />
	</div>
	<div class="flex flex-wrap gap-5">
		{#if regions.length > 1}
			<SeatFilterToggles legend={m.regionalGroup()} toggles={regionToggles} />
		{/if}
		{#if committees.length > 1}
			<SeatFilterToggles legend={m.seatOverviewInAllCommittees()} toggles={committeeToggles} />
		{/if}
	</div>
</div>
