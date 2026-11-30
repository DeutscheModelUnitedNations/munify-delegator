<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import { stripPosition } from '#lib/countryStats/comparison';
	import type { IndicatorGroup } from '#lib/countryStats/catalogue';
	import IndicatorHeading from './IndicatorHeading.svelte';
	import PositionStrip from './PositionStrip.svelte';
	import { comparedValue } from './comparisonFigure';

	/**
	 * Two countries' figures of one topic side by side, the own (first) one in the primary colour.
	 * Loads in a `LoadingBoundary` keyed by group and countries (`CompareWithCountry`).
	 */
	interface Props {
		group: IndicatorGroup;
		codes: string[];
	}

	let { group, codes }: Props = $props();

	const indicators = $derived(
		await client.query.countryComparison({
			__args: { group, alpha3Codes: codes },
			indicator: true,
			countries: { alpha3Code: true, value: true, year: true, worldRank: true },
			worldCount: true
		})
	);

	const name = (code: string) => getFullTranslatedCountryNameFromISO3Code(code);

	type Row = (typeof indicators)[number];
	type Mark = { position: number; label: string; tone: 'primary' | 'secondary' };

	/** The compared countries' marks on the strip, the own (first) one in the primary colour */
	function marksOf(row: Row): Mark[] {
		return row.countries.flatMap((country, index): Mark[] => {
			if (!country.worldRank) return [];
			const rank = m.countryComparisonRank({
				rank: String(country.worldRank),
				count: String(row.worldCount)
			});
			return [
				{
					position: stripPosition({ rank: country.worldRank, count: row.worldCount }),
					label: `${name(country.alpha3Code)}: ${rank}`,
					tone: index === 0 ? 'primary' : 'secondary'
				}
			];
		});
	}
</script>

<ul class="flex flex-col gap-3">
	{#each indicators as row (row.indicator)}
		<li class="bg-base-200 rounded-box flex flex-col gap-3 p-4">
			<IndicatorHeading indicator={row.indicator} />
			<dl class="grid grid-cols-1 gap-2 sm:grid-cols-2">
				{#each row.countries as country (country.alpha3Code)}
					<div>
						<dt class="text-base-content/60 text-xs">{name(country.alpha3Code)}</dt>
						<dd class="font-semibold">
							{comparedValue({
								indicator: row.indicator,
								value: country.value,
								year: country.year,
								locale: getLocale()
							})}
						</dd>
						{#if country.worldRank}
							<dd class="text-base-content/60 text-xs">
								{m.countryComparisonRank({
									rank: String(country.worldRank),
									count: String(row.worldCount)
								})}
							</dd>
						{/if}
					</div>
				{/each}
			</dl>
			<PositionStrip label={m.countryComparisonStripLabel()} marks={marksOf(row)} />
		</li>
	{/each}
</ul>
