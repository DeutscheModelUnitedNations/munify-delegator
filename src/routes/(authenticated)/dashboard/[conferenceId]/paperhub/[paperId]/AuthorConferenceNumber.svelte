<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { authorConferenceLabel } from '../paperDisplay';

	let { paperId }: { paperId: string } = $props();

	const paper = $derived(
		await client.liveQuery.paper({ __args: { id: paperId }, authorConferenceNumber: true })
	);
	const number = $derived(paper?.authorConferenceNumber ?? null);
</script>

{#if number !== null}
	<span class="text-base-content/30">•</span>
	<div class="tooltip" data-tip={m.authorConferenceHint()}>
		<span
			class="badge badge-sm gap-1 {number === 1 ? 'badge-accent' : 'badge-ghost'}"
			data-testid="author-conference-number"
		>
			<i aria-hidden="true" class="ph-duotone ph-medal"></i>
			{authorConferenceLabel(number)}
		</span>
	</div>
{/if}
