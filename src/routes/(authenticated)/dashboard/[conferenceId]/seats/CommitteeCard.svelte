<!--
	@component
	One committee of the seat overview: its agenda items (teasers open in the drawer) and the flags of the nations seated in it.
-->
<script lang="ts">
	import Flag from '#lib/components/Flag.svelte';
	import { m } from '#lib/paraglide/messages';
	import type { NationSeatRow } from './seatFilters';

	interface Props {
		committee: {
			abbreviation: string;
			name: string;
			numOfSeatsPerDelegation: number;
			agendaItems: { id: string; title: string; teaserText?: string | null }[];
			nations: NationSeatRow[];
		};
		/** Opens the agenda item with this id in full */
		onReadMore: (agendaItemId: string) => void;
	}

	let { committee, onReadMore }: Props = $props();
</script>

<article class="border-base-300 bg-base-100 flex flex-col gap-4 border p-6">
	<div class="flex items-center gap-3">
		<span class="badge badge-neutral font-bold">{committee.abbreviation}</span>
		<h3 class="text-xl font-bold">{committee.name}</h3>
	</div>
	<p class="text-base-content/70 text-sm">
		{m.seatOverviewCommitteeMeta({
			nations: committee.nations.length,
			perDelegation: committee.numOfSeatsPerDelegation,
			delegates: committee.nations.length * committee.numOfSeatsPerDelegation
		})}
	</p>
	{#if committee.agendaItems.length > 0}
		<ol class="flex flex-col gap-3">
			{#each committee.agendaItems as item, index (item.id)}
				<li class="flex gap-3">
					<span class="text-primary min-w-5 font-bold">{index + 1}.</span>
					<div class="flex min-w-0 flex-col gap-1">
						<span class="font-bold">{item.title}</span>
						{#if item.teaserText}
							<p class="text-base-content/70 line-clamp-2 text-sm">{item.teaserText}</p>
							<button
								type="button"
								class="link link-primary self-start text-sm"
								onclick={() => onReadMore(item.id)}
							>
								{m.seatOverviewReadMore({ title: item.title })}
							</button>
						{/if}
					</div>
				</li>
			{/each}
		</ol>
	{/if}
	{#if committee.nations.length > 0}
		<div class="border-base-300 mt-auto flex flex-col gap-2 border-t pt-3">
			<h4 class="text-base-content/70 text-xs font-bold tracking-wider uppercase">
				{m.seatOverviewCommitteeNations()}
			</h4>
			<ul class="flex flex-wrap gap-1">
				{#each committee.nations as nation (nation.id)}
					<li title={nation.name}>
						<Flag alpha2Code={nation.alpha2Code} size="xs" />
						<span class="sr-only">{nation.name}</span>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</article>
