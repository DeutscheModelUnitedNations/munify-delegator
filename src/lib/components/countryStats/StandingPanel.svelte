<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { stripPosition } from '#lib/countryStats/comparison';
	import PositionStrip from './PositionStrip.svelte';

	/** One country's rank among a set of countries (the world, its regional group) on a strip */
	interface Props {
		title: string;
		country: string;
		standing: { rank: number; count: number } | undefined;
		/** The formatted median of the set */
		median: string | undefined;
		stripLabel: string;
	}

	let { title, country, standing, median, stripLabel }: Props = $props();

	const rank = $derived(
		standing
			? m.countryComparisonRank({ rank: String(standing.rank), count: String(standing.count) })
			: undefined
	);
	const summary = $derived(
		[rank, median ? m.countryComparisonMedian({ value: median }) : undefined]
			.filter(Boolean)
			.join(' · ')
	);
</script>

<div class="flex flex-col gap-2">
	<div class="flex flex-wrap justify-between gap-2 text-xs">
		<span class="font-semibold">{title}</span>
		<span class="text-base-content/60">{summary}</span>
	</div>
	{#if standing && rank}
		<PositionStrip
			label={stripLabel}
			marks={[{ position: stripPosition(standing), label: `${country}: ${rank}`, tone: 'primary' }]}
		/>
	{/if}
</div>
