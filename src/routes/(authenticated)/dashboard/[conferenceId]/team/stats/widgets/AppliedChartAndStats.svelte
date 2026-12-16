<!--
	@component
	The applications: every delegation member and single participant counts as one, sent or not.
	Total, submitted and not submitted describe the whole conference; the split of the submitted
	ones by role follows the filter. Supervisors do not apply and are left out, so
	total = submitted + not submitted, and under "all" submitted = with + without a role.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import { getSelectedHistoryEntry, statsQueryFilter } from '../stats.svelte';
	import StatsDesc from './StatsDesc.svelte';
	import { StackedBarChart } from '#lib/components/charts/echarts/index';
	import {
		acceptanceChartData,
		acceptedOf,
		applicationsPerSeat,
		rejectedOf,
		roleSplitLabels
	} from './chartData';
	import { comparableRoleBased } from '../statsHistory';

	let { conferenceId }: { conferenceId: string } = $props();

	const [stats, conference] = $derived(
		await Promise.all([
			client.query.getConferenceStatistics({
				__args: { conferenceId, filter: statsQueryFilter() },
				registered: {
					total: true,
					applied: true,
					notApplied: true,
					delegations: { total: true, applied: true },
					delegationMembers: { total: true, applied: true },
					singleParticipants: { total: true, applied: true }
				},
				roleBased: {
					delegationMembersWithRole: true,
					delegationMembersWithoutRole: true,
					singleParticipantsWithRole: true,
					singleParticipantsWithoutRole: true
				},
				seats: { total: true }
			}),
			client.liveQuery.conference({ __args: { id: conferenceId }, assignmentReleased: true })
		])
	);
	const assignmentReleased = $derived(conference.assignmentReleased);
	const labels = $derived(roleSplitLabels(assignmentReleased));
	const registered = $derived(stats.registered);

	const chartData = $derived(acceptanceChartData({ stats, assignmentReleased }));

	const historic = $derived(getSelectedHistoryEntry()?.stats);
	const historicRoleBased = $derived(comparableRoleBased(historic));

	const withRole = $derived(acceptedOf(stats.roleBased));
	const withoutRole = $derived(rejectedOf(stats.roleBased));

	const number = (n: number) => n.toLocaleString(getLocale());
	const perSeat = $derived(
		applicationsPerSeat({ submitted: registered.applied, seats: stats.seats.total })
	);

	const statItems: {
		title: string;
		value: number;
		historicValue: number | undefined;
		valueClass: string;
	}[] = $derived([
		{
			title: m.statsApplicationsTotal(),
			value: registered.total,
			historicValue: historic?.registered.total,
			valueClass: ''
		},
		{
			title: m.registrationApplied(),
			value: registered.applied,
			historicValue: historic?.registered.applied,
			valueClass: ''
		},
		{
			title: m.registrationNotApplied(),
			value: registered.notApplied,
			historicValue: historic?.registered.notApplied,
			valueClass: ''
		},
		{
			title: labels.withRole,
			value: withRole,
			historicValue: historicRoleBased ? acceptedOf(historicRoleBased) : undefined,
			valueClass: 'text-success'
		},
		{
			title: labels.withoutRole,
			value: withoutRole,
			historicValue: historicRoleBased ? rejectedOf(historicRoleBased) : undefined,
			valueClass: 'text-warning'
		}
	]);
</script>

<section
	class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12 xl:col-span-12"
	data-tour="team.stats.totals"
>
	<div class="card-body p-4">
		<h2 class="card-title text-base font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-chart-pie text-base-content/70"></i>
			{m.statsApplications()}
		</h2>
		<p class="text-xs text-base-content/60">{m.statsTotalDisclaimer()}</p>

		<div class="stats stats-vertical sm:stats-horizontal w-full max-sm:grid-cols-2">
			{#each statItems as item (item.title)}
				<div class="stat py-3 px-4">
					<div class="stat-title text-xs">{item.title}</div>
					<div class="stat-value text-2xl {item.valueClass}">{number(item.value)}</div>
					<StatsDesc currentValue={item.value} historicValue={item.historicValue} />
				</div>
			{/each}
		</div>

		{#if chartData.length > 0}
			<div class="mt-3">
				<StackedBarChart data={chartData} height="40px" showPercentage={true} />
			</div>
		{/if}

		<ul class="text-sm text-base-content/70 mt-2 flex flex-col gap-1">
			<li>
				{m.statsApplicationsDelegations({
					submitted: number(registered.delegations.applied),
					total: number(registered.delegations.total),
					membersSubmitted: number(registered.delegationMembers.applied),
					members: number(registered.delegationMembers.total)
				})}
			</li>
			<li>
				{m.statsApplicationsSingles({
					submitted: number(registered.singleParticipants.applied),
					total: number(registered.singleParticipants.total)
				})}
			</li>
			{#if perSeat !== undefined}
				<li>
					{m.statsApplicationsPerSeat({
						submitted: number(registered.applied),
						seats: number(stats.seats.total),
						perSeat: perSeat.toLocaleString(getLocale())
					})}
				</li>
			{/if}
		</ul>
	</div>
</section>
