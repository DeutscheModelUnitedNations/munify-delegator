<script lang="ts">
	import Flag from '#lib/components/Flag.svelte';
	import { m } from '#lib/paraglide/messages';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import { countryFactsOf } from '#lib/countryStats/countryFacts';
	import CountryFacts from './CountryFacts.svelte';
	import CountryGlobe from './CountryGlobe.svelte';
	import CountryIndicatorStats from './CountryIndicatorStats.svelte';
	import LoadingBoundary from './LoadingBoundary.svelte';
	import CountryComparisonSection from './CountryComparisonSection.svelte';

	/**
	 * Everything the app knows about a country for preparing its delegation: a globe with the
	 * country and its neighbours, facts from world-countries and figures from the World Bank. Each
	 * part loads on its own, so a slow World Bank holds up nothing else.
	 */
	interface Props {
		countryCode: string;
		/** With these, comparing countries shows below the figures */
		comparison?: { conferenceId: string; roleId: string | undefined };
	}

	let { countryCode, comparison }: Props = $props();

	const facts = $derived(countryFactsOf(countryCode));
</script>

<div class="flex flex-col gap-6">
	<div class="flex items-center gap-4">
		{#if facts}
			<Flag alpha2Code={facts.alpha2Code.toLowerCase()} size="sm" />
		{/if}
		<div>
			<div class="text-base-content/60 text-xs">{m.countryOfficialName()}</div>
			<div class="text-xl font-bold">{getFullTranslatedCountryNameFromISO3Code(countryCode)}</div>
		</div>
	</div>

	{#if facts}
		<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
			<LoadingBoundary what="the country globe" blockClass="h-80 md:h-96">
				<CountryGlobe {facts} />
			</LoadingBoundary>
			<CountryFacts {facts} />
		</div>
	{/if}

	<LoadingBoundary
		what="the World Bank figures"
		browserOnly
		blocks={6}
		blockClass="h-28"
		gridClass="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
	>
		<CountryIndicatorStats {countryCode} />
	</LoadingBoundary>

	<p class="text-base-content/60 text-xs">{m.countryStatsSources()}</p>

	{#if comparison}
		<CountryComparisonSection
			conferenceId={comparison.conferenceId}
			{countryCode}
			roleId={comparison.roleId}
		/>
	{/if}
</div>
