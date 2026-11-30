<script lang="ts">
	import { INDICATOR_LABELS } from '#lib/countryStats/indicatorLabels';
	import { isIndicatorCode } from '#lib/countryStats/catalogue';

	let { indicator }: { indicator: string } = $props();

	const label = $derived(isIndicatorCode(indicator) ? INDICATOR_LABELS[indicator] : undefined);
</script>

<div>
	<h4 class="font-semibold">{label?.title() ?? indicator}</h4>
	{#if label}
		<p class="text-base-content/60 text-xs">{label.desc()}</p>
	{/if}
</div>
