<script lang="ts">
	import Flag from '#lib/components/Flag.svelte';
	import { m } from '#lib/paraglide/messages';
	import type { NationSeatRow } from './seatFilters';

	interface Props {
		title: string;
		rows: NationSeatRow[];
		committees: { id: string; abbreviation: string; name: string }[];
		/** Committees the filter chose, highlighted as columns */
		chosen: readonly string[];
	}

	let { title, rows, committees, chosen }: Props = $props();

	const highlight = (committeeId: string) => (chosen.includes(committeeId) ? 'bg-base-200' : '');
	const seatLook = (seats: number) => (seats > 1 ? 'bg-accent' : 'bg-accent/30');
</script>

<div class="flex flex-col gap-3">
	<h3 class="text-primary text-xl font-light">
		{title} <span class="text-base-content/70 text-base">({rows.length})</span>
	</h3>
	<div class="overflow-x-auto">
		<table class="table-sm table">
			<caption class="sr-only">{title}</caption>
			<thead>
				<tr class="border-neutral border-b-2">
					<th scope="col" class="w-1/4 min-w-48">{m.nations()}</th>
					{#each committees as committee (committee.id)}
						<th scope="col" class="text-center {highlight(committee.id)}" title={committee.name}>
							<span aria-hidden="true">{committee.abbreviation}</span>
							<span class="sr-only">{committee.name}</span>
						</th>
					{/each}
					<th scope="col" class="text-right">{m.total()}</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as nation (nation.id)}
					<tr>
						<th scope="row" class="font-normal">
							<span class="flex items-center gap-3">
								<Flag alpha2Code={nation.alpha2Code} size="xs" />
								{nation.name}
							</span>
						</th>
						{#each committees as committee (committee.id)}
							{@const seats = nation.seatsByCommittee[committee.id] ?? 0}
							<td class="text-center {highlight(committee.id)}">
								{#if seats > 0}
									<span
										class="inline-flex size-7 items-center justify-center text-sm font-bold {seatLook(
											seats
										)}"
									>
										{seats}
									</span>
								{:else}
									<span aria-hidden="true" class="text-base-content/40">–</span>
									<span class="sr-only">{m.seatOverviewNotRepresented()}</span>
								{/if}
							</td>
						{/each}
						<td class="text-right text-lg font-bold">{nation.total}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
