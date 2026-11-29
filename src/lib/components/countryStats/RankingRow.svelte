<script lang="ts">
	import Flag from '#lib/components/Flag.svelte';
	import { alpha3ToAlpha2 } from '#lib/helpers/countryCodes';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';

	/** One nation of the committee ranking: name, a bar for its value, the value */
	interface Props {
		alpha3Code: string;
		/** bar length 0–1; none without a figure */
		share: number | undefined;
		value: string;
		own: boolean;
	}

	let { alpha3Code, share, value, own }: Props = $props();

	const alpha2 = $derived(alpha3ToAlpha2(alpha3Code)?.toLowerCase());
</script>

<li class="flex items-center gap-3 text-sm" aria-current={own ? 'true' : undefined}>
	<span class="flex w-36 shrink-0 items-center gap-2 sm:w-56 {own ? 'font-bold' : ''}">
		{#if alpha2}<Flag alpha2Code={alpha2} size="xs" />{/if}
		<span class="truncate">{getFullTranslatedCountryNameFromISO3Code(alpha3Code)}</span>
	</span>
	<span class="flex min-w-0 flex-1 items-center gap-2">
		{#if share !== undefined}
			<span
				class="h-3 shrink-0 rounded-full {own ? 'bg-primary' : 'bg-base-content/30'}"
				style:width="{share * 60}%"
			></span>
		{/if}
		<span class="text-base-content/70 truncate text-xs {own ? 'font-bold' : ''}">{value}</span>
	</span>
</li>
