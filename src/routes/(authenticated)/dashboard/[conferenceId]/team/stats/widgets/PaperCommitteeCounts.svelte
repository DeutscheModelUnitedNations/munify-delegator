<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { statsQueryFilter } from '../stats.svelte';

	let { conferenceId }: { conferenceId: string } = $props();

	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId, filter: statsQueryFilter() },
			paperStats: { byCommittee: { committeeId: true, abbreviation: true, count: true } }
		})
	);
	const byCommittee = $derived(stats.paperStats.byCommittee.toSorted((a, b) => b.count - a.count));
</script>

<section class="card border-base-300 bg-base-200 border">
	<div class="card-body p-4">
		<h2 class="card-title text-base font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-users-three text-base-content/70"></i>
			{m.statsPapersByCommittee()}
		</h2>
		{#if byCommittee.length === 0}
			<p class="text-base-content/60 text-sm">{m.noDataAvailable()}</p>
		{:else}
			<div class="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-6">
				{#each byCommittee as committee (committee.committeeId)}
					<div class="bg-base-100 rounded-field flex items-center gap-2 p-2">
						<span class="badge badge-primary badge-sm">{committee.abbreviation}</span>
						<span class="text-sm font-semibold">{committee.count}</span>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</section>
