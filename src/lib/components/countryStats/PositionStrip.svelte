<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/**
	 * Where countries stand for one indicator, by rank: lowest value left, highest right, the
	 * median in the middle. Neutral on purpose: no good/bad colours, just positions.
	 */
	interface Props {
		/** position 0–1 (`stripPosition`), and what a screen reader hears for the mark */
		marks: { position: number; label: string; tone: 'primary' | 'secondary' }[];
		label: string;
	}

	let { marks, label }: Props = $props();
</script>

<div class="flex flex-col gap-1">
	<div
		role="img"
		aria-label={`${label}: ${marks.map((mark) => mark.label).join('; ')}`}
		class="bg-base-300 relative h-2 rounded-full"
	>
		<span class="bg-base-content/40 absolute top-1/2 left-1/2 h-4 w-px -translate-y-1/2"></span>
		{#each marks as mark, index (index)}
			<span
				class="border-base-100 absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 shadow {mark.tone ===
				'primary'
					? 'bg-primary'
					: 'bg-secondary'}"
				style:left="{mark.position * 100}%"
				title={mark.label}
			></span>
		{/each}
	</div>
	<div class="text-base-content/60 flex justify-between text-xs" aria-hidden="true">
		<span>{m.countryComparisonLowest()}</span>
		<span>{m.countryComparisonMedianLabel()}</span>
		<span>{m.countryComparisonHighest()}</span>
	</div>
</div>
