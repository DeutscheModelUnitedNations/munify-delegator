<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { DEFAULT_PARTNER } from '#lib/countryStats/comparison';
	import type { IndicatorGroup } from '#lib/countryStats/catalogue';
	import CountryPicker from './CountryPicker.svelte';
	import LoadingBoundary from './LoadingBoundary.svelte';
	import WorldStandingFigures from './WorldStandingFigures.svelte';

	/** One country's rank in the world and in its UN regional group, with both medians */
	interface Props {
		group: IndicatorGroup;
		countryCode: string | undefined;
	}

	let { group, countryCode }: Props = $props();

	let pickedCountry = $state(DEFAULT_PARTNER);
	const country = $derived(countryCode ?? pickedCountry);
</script>

<div class="flex flex-col gap-4">
	{#if !countryCode}
		<CountryPicker
			label={m.countryComparisonCountry()}
			value={pickedCountry}
			onchange={(code) => (pickedCountry = code)}
		/>
	{/if}

	<LoadingBoundary
		what="the standing in the world"
		key={`${group}:${country}`}
		blocks={4}
		blockClass="h-40"
	>
		<WorldStandingFigures {group} {country} />
	</LoadingBoundary>
</div>
