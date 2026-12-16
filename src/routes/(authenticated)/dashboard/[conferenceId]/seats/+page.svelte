<script lang="ts">
	import BackToDashboard from '#lib/components/BackToDashboard.svelte';
	import Seo from '#lib/components/Seo.svelte';
	import AccentStripe from '#lib/components/AccentStripe.svelte';
	import { isIndexableConference } from '#lib/seo/conferenceSeo';
	import { m } from '#lib/paraglide/messages';
	import { fetchConferenceSeats, nationSeatRows, nonStateActorsOf } from './conferenceSeats';
	import CommitteeCards from './CommitteeCards.svelte';
	import NationSeats from './NationSeats.svelte';
	import NsaCards from './NsaCards.svelte';
	import type { PageProps } from './$types';

	let { params: routeParams }: PageProps = $props();

	const conferenceId = $derived(routeParams.conferenceId);
	const conference = $derived(await fetchConferenceSeats(conferenceId));
	const nations = $derived(nationSeatRows(conference));
	const nonStateActors = $derived(nonStateActorsOf(conference));
	const stats = $derived([
		{ value: conference.committees.length, label: m.committees() },
		{
			value: conference.committees.reduce((sum, c) => sum + c.agendaItems.length, 0),
			label: m.seatOverviewStatTopics()
		},
		{ value: nations.length, label: m.nations() },
		{ value: nonStateActors.length, label: m.nsaPool() },
		{
			value:
				nations.reduce((sum, nation) => sum + nation.total, 0) +
				nonStateActors.reduce((sum, nsa) => sum + (nsa.seatAmount ?? 0), 0),
			label: m.seatOverviewStatSeats()
		}
	]);
	const sections = $derived([
		{ id: 'committees', label: m.seatOverviewCommitteesHeading(), show: true },
		{ id: 'nations', label: m.nations(), show: nations.length > 0 },
		{ id: 'non-state-actors', label: m.nsaPool(), show: nonStateActors.length > 0 }
	]);
</script>

<Seo
	title="{conference.title} – {m.conferenceSeats()}"
	description={m.seoSeatsDescription({ title: conference.longTitle || conference.title })}
	noindex={!isIndexableConference(conference)}
/>

<div class="flex w-full flex-col gap-6 p-4 max-sm:px-0">
	<BackToDashboard {conferenceId} />

	<header class="bg-neutral text-neutral-content flex flex-col gap-5 px-6 py-10 sm:px-10 sm:py-14">
		<AccentStripe inverse />
		<h1 class="text-4xl font-extralight tracking-tight sm:text-6xl">{m.conferenceSeats()}</h1>
		<p class="text-lg font-bold">{conference.longTitle || conference.title}</p>
		<p class="max-w-prose text-base leading-relaxed">{m.seatOverviewIntro()}</p>
		<dl class="mt-2 grid grid-cols-2 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
			{#each stats as stat (stat.label)}
				<div class="border-neutral-content/25 flex flex-col-reverse gap-1 border-l px-4">
					<dt class="text-sm">{stat.label}</dt>
					<dd class="text-4xl leading-none font-extralight">{stat.value}</dd>
				</div>
			{/each}
		</dl>
	</header>

	<nav aria-label={m.seatOverviewSections()} class="border-base-300 border-b">
		<ul class="flex flex-wrap gap-x-6">
			{#each sections.filter((section) => section.show) as section (section.id)}
				<li>
					<a href="#{section.id}" class="link-hover inline-block py-3 font-bold">{section.label}</a>
				</li>
			{/each}
		</ul>
	</nav>

	<div class="flex flex-col gap-16 pb-12">
		<CommitteeCards committees={conference.committees} {nations} />
		{#if nations.length > 0}
			<NationSeats committees={conference.committees} {nations} />
		{/if}
		{#if nonStateActors.length > 0}
			<NsaCards {nonStateActors} />
		{/if}
	</div>
</div>
