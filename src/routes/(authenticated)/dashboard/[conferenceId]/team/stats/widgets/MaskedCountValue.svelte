<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	// A count of a breakdown the API may withhold (`StatisticsMaskedCount`).
	let { value }: { value: { count?: number | null; fewerThanFive: boolean } } = $props();
</script>

{#if value.count != null}
	{value.count}
{:else if value.fewerThanFive}
	{m.statsMessagesFewerThanFive()}
{:else}
	<span class="text-base-content/60" title={m.statsMessagesWithheldTitle()}>
		{m.statsMessagesWithheld()}
	</span>
{/if}
