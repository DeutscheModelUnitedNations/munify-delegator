<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import ConferenceSelectorCard from './ConferenceSelectorCard.svelte';
	import LoadError from '#lib/components/LoadError.svelte';

	interface Props {
		conferenceIds: string[];
	}

	let { conferenceIds }: Props = $props();
</script>

<section
	class="border-primary/30 bg-primary/5 flex flex-col gap-6 rounded-box border-2 p-6 shadow-sm max-sm:gap-4 max-sm:p-3"
>
	<div class="flex items-center gap-3">
		<h2 class="text-2xl font-bold tracking-tight">{m.yourConferences()}</h2>
		<span class="badge badge-primary badge-sm">{conferenceIds.length}</span>
	</div>
	<div class="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
		{#each conferenceIds as conferenceId (conferenceId)}
			<!-- a card that cannot load fails alone, not the whole list -->
			<svelte:boundary>
				<ConferenceSelectorCard {conferenceId} />
				{#snippet failed(_error, reset)}
					<LoadError onretry={reset} />
				{/snippet}
			</svelte:boundary>
		{/each}
	</div>
</section>
