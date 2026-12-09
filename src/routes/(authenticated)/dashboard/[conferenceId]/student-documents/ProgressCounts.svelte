<!--
	@component
	What waits among a supervisor's students, counted (`progressCounts`).
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { progressCounts } from './studentProgress';

	interface Props {
		counts: ReturnType<typeof progressCounts>;
		total: number;
	}

	let { counts, total }: Props = $props();

	const tiles = $derived([
		{ title: m.studentDocumentsToSign(), value: String(counts.toSign) },
		{ title: m.studentDocumentsNamesMissing(), value: String(counts.namesMissing) },
		{ title: m.studentDocumentsToPrint(), value: String(counts.toPrint) },
		{ title: m.studentDocumentsToSend(), value: String(counts.toSend) },
		{ title: m.studentDocumentsDone(), value: `${counts.done} / ${total}` }
	]);
</script>

<div class="flex flex-col gap-2" data-tour="students.counts">
	<div class="stats stats-vertical sm:stats-horizontal bg-base-200 w-full">
		{#each tiles as tile (tile.title)}
			<div class="stat">
				<div class="stat-title whitespace-normal">{tile.title}</div>
				<div class="stat-value text-2xl">{tile.value}</div>
			</div>
		{/each}
	</div>
	{#if counts.problems > 0}
		<p class="text-error text-sm">
			<i aria-hidden="true" class="ph-duotone ph-warning"></i>
			{m.studentDocumentsProblems({ count: counts.problems })}
		</p>
	{/if}
</div>
