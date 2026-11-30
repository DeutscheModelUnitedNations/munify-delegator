<script lang="ts">
	import Flag from '#lib/components/Flag.svelte';
	import { m } from '#lib/paraglide/messages';
	import { alpha3ToAlpha2 } from '#lib/helpers/countryCodes';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import { onMount, untrack } from 'svelte';
	import {
		DEFAULT_PARTNER,
		defaultPartner,
		partnerFor,
		rememberPartner,
		rememberedPartner
	} from '#lib/countryStats/comparison';
	import type { IndicatorGroup } from '#lib/countryStats/catalogue';
	import CountryPicker from './CountryPicker.svelte';
	import CountryPairFigures from './CountryPairFigures.svelte';
	import LoadingBoundary from './LoadingBoundary.svelte';

	/**
	 * The own country next to one other. Without an own country (a non-state actor's delegation)
	 * both are picked.
	 */
	interface Props {
		group: IndicatorGroup;
		countryCode: string | undefined;
	}

	let { group, countryCode }: Props = $props();

	let pickedBase = $state(DEFAULT_PARTNER);
	const base = $derived(countryCode ?? pickedBase);
	// Germany on the server and in the first render; the browser's remembered pick right after,
	// so server and browser render the same page
	let pickedPartner = $state(defaultPartner(untrack(() => countryCode ?? pickedBase)));
	onMount(() => {
		pickedPartner = rememberedPartner({ own: base });
	});
	// the own country can change while the page stays open (another assignment): never compare a
	// country with itself
	const partner = $derived(partnerFor({ own: base, picked: pickedPartner }));

	function pickPartner(code: string) {
		pickedPartner = code;
		rememberPartner({ code });
	}

	const codes = $derived([base, partner]);
	const name = (code: string) => getFullTranslatedCountryNameFromISO3Code(code);
	const flag = (code: string) => alpha3ToAlpha2(code)?.toLowerCase();
</script>

<div class="flex flex-col gap-4">
	<div class="flex flex-wrap items-end gap-4">
		{#if !countryCode}
			<CountryPicker
				label={m.countryComparisonCountry()}
				value={pickedBase}
				exclude={partner}
				onchange={(code) => (pickedBase = code)}
			/>
		{/if}
		<CountryPicker
			label={m.countryComparisonPartner()}
			value={partner}
			exclude={base}
			onchange={pickPartner}
		/>
	</div>

	<div class="flex flex-wrap gap-4 text-sm" aria-hidden="true">
		{#each codes as code, index (code)}
			<span class="flex items-center gap-2">
				<span class="h-3 w-3 rounded-full {index === 0 ? 'bg-primary' : 'bg-secondary'}"></span>
				{#if flag(code)}<Flag alpha2Code={flag(code)} size="xs" />{/if}
				{name(code)}
			</span>
		{/each}
	</div>

	<LoadingBoundary
		what="the comparison with another country"
		key={`${group}:${codes.join(',')}`}
		blocks={4}
		blockClass="h-28"
	>
		<CountryPairFigures {group} {codes} />
	</LoadingBoundary>
</div>
