<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { committeeRanking } from '#lib/countryStats/comparison';
	import { indicatorsOfGroup, type IndicatorGroup } from '#lib/countryStats/catalogue';
	import { INDICATOR_LABELS } from '#lib/countryStats/indicatorLabels';
	import IndicatorHeading from './IndicatorHeading.svelte';
	import OptionSelect from './OptionSelect.svelte';
	import RankingRow from './RankingRow.svelte';
	import { comparedValue } from './comparisonFigure';

	/** One committee's nations for one indicator, as a sorted bar list */
	interface Props {
		group: IndicatorGroup;
		countryCode: string | undefined;
		committees: { id: string; name: string; nations: string[] }[];
	}

	let { group, countryCode, committees }: Props = $props();

	let pickedCommittee = $state<string>();
	const committee = $derived(committees.find(({ id }) => id === pickedCommittee) ?? committees[0]);
	const nations = $derived(committee?.nations ?? []);

	let pickedIndicator = $state<string>();
	const groupIndicators = $derived(indicatorsOfGroup(group));
	const indicator = $derived(
		groupIndicators.find((code) => code === pickedIndicator) ?? groupIndicators[0]
	);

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

{#if committees.length === 0}
	<p class="text-base-content/60 text-sm">{m.countryComparisonNoCommittees()}</p>
{:else}
	<div class="flex flex-col gap-4">
		<div class="flex flex-wrap items-end gap-4">
			<OptionSelect
				label={m.countryComparisonCommittee()}
				value={committee?.id}
				options={committees.map(({ id, name }) => ({ value: id, label: name }))}
				onchange={(id) => (pickedCommittee = id)}
			/>
			<OptionSelect
				label={m.countryComparisonIndicator()}
				value={indicator}
				options={groupIndicators.map((code) => ({
					value: code,
					label: INDICATOR_LABELS[code].title()
				}))}
				onchange={(code) => (pickedIndicator = code)}
			/>
		</div>

		{#if indicator}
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
		{/if}
	</div>
{/if}
