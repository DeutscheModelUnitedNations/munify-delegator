<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/**
	 * Well-known rankings whose licences do not let us show their figures (permission needed,
	 * no derivatives): linked, not shown. The overview pages, which list every country.
	 */
	const rankings = [
		{
			href: 'https://freedomhouse.org/countries/freedom-world/scores',
			label: m.countryComparisonFreedomHouse
		},
		{ href: 'https://rsf.org/en/index', label: m.countryComparisonPressFreedom },
		{ href: 'https://www.transparency.org/en/cpi', label: m.countryComparisonCorruptionIndex }
	];
</script>

<div class="flex flex-col gap-1">
	<h4 class="text-sm font-semibold">{m.countryComparisonRankings()}</h4>
	<p class="text-base-content/60 text-xs">{m.countryComparisonRankingsHint()}</p>
	<ul class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
		{#each rankings as ranking (ranking.href)}
			<li>
				<a class="link link-primary" href={ranking.href} target="_blank" rel="noopener noreferrer">
					{ranking.label()}
					<i aria-hidden="true" class="ph-duotone ph-arrow-square-out"></i>
					<span class="sr-only">({m.countryComparisonOpensInNewTab()})</span>
				</a>
			</li>
		{/each}
	</ul>
</div>
