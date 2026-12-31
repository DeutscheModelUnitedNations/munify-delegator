<script lang="ts">
	import { LIST_LIMITS } from '#lib/api/listLimits';
	import { client } from '#lib/api/rumbleClient/client';
	import Tab from '#lib/components/tabs/Tab.svelte';
	import Tabs from '#lib/components/tabs/Tabs.svelte';
	import { m } from '#lib/paraglide/messages';
	import { INDICATOR_GROUPS, type IndicatorGroup } from '#lib/countryStats/catalogue';
	import CompareInCommittee from './CompareInCommittee.svelte';
	import CompareInWorld from './CompareInWorld.svelte';
	import CompareWithCountry from './CompareWithCountry.svelte';
	import RankingLinks from './RankingLinks.svelte';

	/**
	 * Comparing countries (`docs/plans/country-comparison.md`): the own country next to another,
	 * among its committee's nations, or in the world and its UN regional group, per topic tab.
	 * Without an own country (a non-state actor's delegation) the countries are picked.
	 */
	interface Props {
		conferenceId: string;
		/** The assigned nation (alpha-3); none for a non-state actor */
		countryCode: string | undefined;
		/** The delegation's role, whose committees the committee view offers */
		roleId: string | undefined;
	}

	let { conferenceId, countryCode, roleId }: Props = $props();

	const conference = $derived(
		await client.subscribe.conference({
			__args: { id: conferenceId },
			committees: {
				__args: { limit: LIST_LIMITS.committees },
				name: true,
				roles: { __args: { limit: LIST_LIMITS.committeeRoles }, nation: { alpha3Code: true } }
			}
		})
	);

	/** The committees with nations; the delegation's own, or every one if it sits in none */
	const committees = $derived.by(() => {
		const withNations = conference.committees.map((committee) => ({
			id: committee.id,
			name: committee.name,
			own: committee.roles.some((role) => role.id === roleId),
			nations: committee.roles.flatMap((role) =>
				role.nation ? [role.nation.alpha3Code.toUpperCase()] : []
			)
		}));
		const seated = withNations.filter((committee) => committee.nations.length > 0);
		const own = seated.filter((committee) => committee.own);
		return own.length > 0 ? own : seated;
	});

	type View = 'country' | 'committee' | 'world';
	let view = $state<View>('country');
	let group = $state<IndicatorGroup>('governance');

	const views: { id: View; label: () => string; icon: string }[] = [
		{ id: 'country', label: m.countryComparisonViewCountry, icon: 'arrows-left-right' },
		{ id: 'committee', label: m.countryComparisonViewCommittee, icon: 'users-four' },
		{ id: 'world', label: m.countryComparisonViewWorld, icon: 'globe-hemisphere-east' }
	];

	const groupLabels: Record<IndicatorGroup, { label: () => string; icon: string }> = {
		governance: { label: m.countryComparisonGroupGovernance, icon: 'bank' },
		economy: { label: m.countryComparisonGroupEconomy, icon: 'chart-line-up' },
		society: { label: m.countryComparisonGroupSociety, icon: 'users-three' },
		climateSecurity: { label: m.countryComparisonGroupClimateSecurity, icon: 'leaf' }
	};
</script>

<section class="flex flex-col gap-4" aria-labelledby="country-comparison-title">
	<div>
		<h3 id="country-comparison-title" class="text-lg font-bold">
			<i aria-hidden="true" class="ph-duotone ph-scales text-primary mr-1"></i>
			{m.countryComparisonTitle()}
		</h3>
		<p class="text-base-content/70 text-sm">{m.countryComparisonDescription()}</p>
	</div>

	<div class="join flex-wrap" role="group" aria-label={m.countryComparisonViews()}>
		{#each views as option (option.id)}
			<button
				type="button"
				class="btn btn-sm join-item {view === option.id ? 'btn-primary' : ''}"
				aria-pressed={view === option.id}
				onclick={() => (view = option.id)}
			>
				<i aria-hidden="true" class="ph-duotone ph-{option.icon}"></i>
				{option.label()}
			</button>
		{/each}
	</div>

	<!-- No width of its own (w-0), the full width as minimum: the tabs scroll on phones instead
	     of widening every container around them -->
	<div class="w-0 min-w-full">
		<Tabs>
			{#each INDICATOR_GROUPS as option (option)}
				<Tab
					title={groupLabels[option].label()}
					icon={groupLabels[option].icon}
					active={group === option}
					onclick={() => (group = option)}
				/>
			{/each}
		</Tabs>
	</div>

	<!-- Each view loads its figures in a boundary keyed by what they are for: a click on a view,
	     topic or country shows at once, with grey blocks until the figures are there -->
	{#if view === 'country'}
		<CompareWithCountry {group} {countryCode} />
	{:else if view === 'committee'}
		<CompareInCommittee {group} {countryCode} {committees} />
	{:else}
		<CompareInWorld {group} {countryCode} />
	{/if}

	<RankingLinks />

	<p class="text-base-content/60 text-xs">{m.countryComparisonSource()}</p>
</section>
