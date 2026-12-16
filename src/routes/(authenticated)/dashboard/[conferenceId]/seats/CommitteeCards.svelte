<script lang="ts">
	import Drawer from '#lib/components/Drawer.svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import CommitteeCard from './CommitteeCard.svelte';
	import SectionHeading from './SectionHeading.svelte';
	import type { ConferenceSeats } from './conferenceSeats';
	import type { NationSeatRow } from './seatFilters';

	interface Props {
		committees: ConferenceSeats['committees'];
		nations: NationSeatRow[];
	}

	let { committees, nations }: Props = $props();

	let openAgendaItemId = $state<string>();

	/** Each committee with its seated nations, named and sorted for reading */
	const cards = $derived(
		committees.map((committee) => ({
			id: committee.id,
			abbreviation: committee.abbreviation,
			name: committee.name,
			numOfSeatsPerDelegation: committee.numOfSeatsPerDelegation,
			agendaItems: committee.agendaItems,
			nations: nations
				.filter((nation) => (nation.seatsByCommittee[committee.id] ?? 0) > 0)
				.sort((x, y) => x.name.localeCompare(y.name, getLocale()))
		}))
	);
	const openAgendaItem = $derived(
		cards
			.flatMap((committee) =>
				committee.agendaItems.map((item) => ({ ...item, committee: committee.name }))
			)
			.find((item) => item.id === openAgendaItemId)
	);
</script>

<section aria-labelledby="committees" class="flex flex-col gap-5">
	<SectionHeading id="committees" title={m.seatOverviewCommitteesHeading()} />
	{#if cards.length === 0}
		<p class="bg-base-200 p-6">{m.seatOverviewNoCommittees()}</p>
	{/if}
	<div class="grid gap-5 lg:grid-cols-2">
		{#each cards as committee (committee.id)}
			<CommitteeCard {committee} onReadMore={(id) => (openAgendaItemId = id)} />
		{/each}
	</div>
</section>

<Drawer
	title={openAgendaItem?.title}
	open={!!openAgendaItem}
	loading={false}
	category={openAgendaItem?.committee ?? ''}
	onClose={() => (openAgendaItemId = undefined)}
>
	<p class="whitespace-pre-wrap">{openAgendaItem?.teaserText}</p>
</Drawer>
