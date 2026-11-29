<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { translateRegionalGroup } from '#lib/utils/enumTranslations';
	import { isRegionalGroup } from '#lib/helpers/seatPlanning/unMembers';
	import { DEFAULT_PARTNER } from '#lib/countryStats/comparison';
	import { catalogueEntry, type IndicatorGroup } from '#lib/countryStats/catalogue';
	import { formatIndicator } from '#lib/countryStats/formatIndicator';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import CountryPicker from './CountryPicker.svelte';
	import IndicatorHeading from './IndicatorHeading.svelte';
	import StandingPanel from './StandingPanel.svelte';
	import { comparedValue } from './comparisonFigure';

	/** One country's rank in the world and in its UN regional group, with both medians */
	interface Props {
		group: IndicatorGroup;
		countryCode: string | undefined;
	}

	let { group, countryCode }: Props = $props();

	let pickedCountry = $state(DEFAULT_PARTNER);
	const country = $derived(countryCode ?? pickedCountry);

	const indicators = $derived(
		await client.query.countryComparison({
			__args: { group, alpha3Codes: [country] },
			indicator: true,
			worldCount: true,
			worldMedian: true,
			countries: {
				alpha3Code: true,
				value: true,
				year: true,
				worldRank: true,
				regionalGroup: true,
				regionRank: true,
				regionCount: true,
				regionMedian: true
			}
		})
	);

	const median = ({ indicator, value }: { indicator: string; value: number | null }) =>
		value === null
			? undefined
			: formatIndicator({
					value,
					format: catalogueEntry(indicator)?.format ?? 'decimal',
					locale: getLocale()
				});

	const countryName = $derived(getFullTranslatedCountryNameFromISO3Code(country));

	const regionName = (regionalGroup: string | null | undefined) =>
		regionalGroup && isRegionalGroup(regionalGroup)
			? translateRegionalGroup({ group: regionalGroup })
			: undefined;
</script>

<div class="flex flex-col gap-4">
	{#if !countryCode}
		<CountryPicker
			label={m.countryComparisonCountry()}
			value={pickedCountry}
			onchange={(code) => (pickedCountry = code)}
		/>
	{/if}

	<ul class="flex flex-col gap-3">
		{#each indicators as row (row.indicator)}
			{@const own = row.countries[0]}
			{#if own}
				<li class="bg-base-200 rounded-box flex flex-col gap-3 p-4">
					<div class="flex flex-wrap items-start justify-between gap-2">
						<IndicatorHeading indicator={row.indicator} />
						<span class="font-semibold">
							{comparedValue({
								indicator: row.indicator,
								value: own.value,
								year: own.year,
								locale: getLocale()
							})}
						</span>
					</div>
					<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
						<StandingPanel
							title={m.countryComparisonWorld()}
							country={countryName}
							standing={own.worldRank ? { rank: own.worldRank, count: row.worldCount } : undefined}
							median={median({ indicator: row.indicator, value: row.worldMedian })}
							stripLabel={m.countryComparisonStripLabel()}
						/>
						<StandingPanel
							title={regionName(own.regionalGroup) ?? m.countryComparisonNotUnMember()}
							country={countryName}
							standing={own.regionRank && own.regionCount
								? { rank: own.regionRank, count: own.regionCount }
								: undefined}
							median={median({ indicator: row.indicator, value: own.regionMedian })}
							stripLabel={m.countryComparisonStripRegionLabel()}
						/>
					</div>
				</li>
			{/if}
		{/each}
	</ul>
</div>
