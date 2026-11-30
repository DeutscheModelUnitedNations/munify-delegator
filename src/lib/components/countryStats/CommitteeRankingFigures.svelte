<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { getLocale } from '#lib/paraglide/runtime';
	import { committeeRanking } from '#lib/countryStats/comparison';
	import type { IndicatorGroup } from '#lib/countryStats/catalogue';
	import IndicatorHeading from './IndicatorHeading.svelte';
	import RankingRow from './RankingRow.svelte';
	import { comparedValue } from './comparisonFigure';

	/**
	 * A committee's nations for one indicator as a sorted bar list. Loads the whole topic in a
	 * `LoadingBoundary` keyed by group and nations (`CompareInCommittee`), so picking another
	 * indicator of the topic needs no request.
	 */
	interface Props {
		group: IndicatorGroup;
		nations: string[];
		indicator: string;
		countryCode: string | undefined;
	}

	let { group, nations, indicator, countryCode }: Props = $props();

	const rows = $derived(
		nations.length > 0
			? await client.query.countryComparison({
					__args: { group, alpha3Codes: nations },
					indicator: true,
					countries: { alpha3Code: true, value: true, year: true }
				})
			: []
	);
	const ranked = $derived(
		committeeRanking(rows.find((row) => row.indicator === indicator)?.countries ?? [])
	);
</script>

<IndicatorHeading {indicator} />
<ol class="flex flex-col gap-1.5">
	{#each ranked as { country, share } (country.alpha3Code)}
		<RankingRow
			alpha3Code={country.alpha3Code}
			{share}
			own={country.alpha3Code === countryCode}
			value={comparedValue({
				indicator,
				value: country.value,
				year: country.year,
				locale: getLocale()
			})}
		/>
	{/each}
</ol>
