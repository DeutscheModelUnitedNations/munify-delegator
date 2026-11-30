<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import Flag from '#lib/components/Flag.svelte';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { alpha3ToAlpha2 } from '#lib/helpers/countryCodes';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import { onMount, untrack } from 'svelte';
	import {
		DEFAULT_PARTNER,
		defaultPartner,
		partnerFor,
		rememberPartner,
		rememberedPartner,
		stripPosition
	} from '#lib/countryStats/comparison';
	import type { IndicatorGroup } from '#lib/countryStats/catalogue';
	import CountryPicker from './CountryPicker.svelte';
	import IndicatorHeading from './IndicatorHeading.svelte';
	import PositionStrip from './PositionStrip.svelte';
	import { comparedValue } from './comparisonFigure';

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
</div>
