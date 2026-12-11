<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { statsQueryFilter } from '../stats.svelte';

	let { conferenceId }: { conferenceId: string } = $props();

	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId, filter: statsQueryFilter() },
			countdowns: { daysUntilConference: true, daysUntilEndRegistration: true }
		})
	);
</script>

<dl class="flex gap-6">
	<div class="flex flex-col gap-1">
		<dt class="flex items-center gap-1.5 text-xs font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-clock-countdown text-base-content/70"></i>
			{m.daysUntilConference()}
		</dt>
		<dd class="text-2xl font-semibold tabular-nums">
			{stats.countdowns.daysUntilConference ?? '-'}
		</dd>
	</div>
	<div class="flex flex-col gap-1">
		<dt class="flex items-center gap-1.5 text-xs font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-check-square-offset text-base-content/70"></i>
			{m.daysUntilEndRegistration()}
		</dt>
		<dd class="text-2xl font-semibold tabular-nums">
			{stats.countdowns.daysUntilEndRegistration ?? '-'}
		</dd>
	</div>
</dl>
