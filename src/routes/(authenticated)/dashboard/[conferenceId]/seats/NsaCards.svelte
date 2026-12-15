<script lang="ts">
	import Flag from '#lib/components/Flag.svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import SectionHeading from './SectionHeading.svelte';
	import type { ConferenceSeats } from './conferenceSeats';

	let { nonStateActors }: { nonStateActors: ConferenceSeats['roles'] } = $props();

	const sorted = $derived(
		nonStateActors.toSorted((a, b) => (a.name ?? '').localeCompare(b.name ?? '', getLocale()))
	);
</script>

<section aria-labelledby="non-state-actors" class="flex flex-col gap-5">
	<SectionHeading id="non-state-actors" title={m.nsaPool()} />
	<p class="max-w-prose">{m.seatOverviewNsaHint()}</p>
	<ul class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
		{#each sorted as nsa (nsa.id)}
			<li class="bg-base-200 flex gap-4 p-6">
				<Flag nsa icon={nsa.icon} size="sm" />
				<div class="flex min-w-0 flex-col gap-1">
					<h3 class="font-bold">{nsa.name}</h3>
					{#if nsa.description}
						<p class="text-base-content/70 text-sm">{nsa.description}</p>
					{/if}
					<p class="pt-1 text-sm font-bold">
						{m.seatOverviewNsaSeats({ count: nsa.seatAmount ?? 0 })}
					</p>
				</div>
			</li>
		{/each}
	</ul>
</section>
