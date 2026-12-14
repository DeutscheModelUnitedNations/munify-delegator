<!--
	@component
	The seats the conference offers and what they are made of: nations in committees, non-state
	actors and individual roles. Supervisors hold no seat; the ones coming in person are added on
	top, to say how many people the conference will have on site at most. Ignores the filter.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import { StackedBarChart } from '#lib/components/charts/echarts/index';
	import { seatCompositionChartData } from './chartData';

	let { conferenceId }: { conferenceId: string } = $props();

	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId },
			seats: {
				total: true,
				nations: { roles: true, seats: true },
				nonStateActors: { roles: true, seats: true },
				customRoles: { roles: true, seats: true }
			},
			supervisorStats: { total: true, plansAttendance: true }
		})
	);
	const seats = $derived(stats.seats);
	const supervisors = $derived(stats.supervisorStats);
	const chartData = $derived(seatCompositionChartData(seats));

	const number = (n: number) => n.toLocaleString(getLocale());

	const parts = $derived([
		{
			title: m.statsSeatsNations(),
			seats: seats.nations.seats,
			detail: m.statsSeatsNationsDetail({ roles: number(seats.nations.roles) })
		},
		{
			title: m.statsSeatsNonStateActors(),
			seats: seats.nonStateActors.seats,
			detail: m.statsSeatsNonStateActorsDetail({ roles: number(seats.nonStateActors.roles) })
		},
		{
			title: m.statsSeatsCustomRoles(),
			seats: seats.customRoles.seats,
			detail: m.statsSeatsCustomRolesDetail({ roles: number(seats.customRoles.roles) })
		}
	]);
</script>

<section
	class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12 xl:col-span-12"
	data-tour="team.stats.seats"
>
	<div class="card-body p-4">
		<h2 class="card-title text-base font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-armchair text-base-content/70"></i>
			{m.statsSeats()}
		</h2>
		<p class="text-xs text-base-content/60">{m.statsSeatsDescription()}</p>

		<div class="stats stats-vertical lg:stats-horizontal w-full">
			<div class="stat py-3 px-4">
				<div class="stat-title text-xs">{m.statsSeatsTotal()}</div>
				<div class="stat-value text-2xl">{number(seats.total)}</div>
				<div class="stat-desc">{m.statsSeatsTotalDetail()}</div>
			</div>
			{#each parts as part (part.title)}
				<div class="stat py-3 px-4">
					<div class="stat-title text-xs">{part.title}</div>
					<div class="stat-value text-2xl">{number(part.seats)}</div>
					<div class="stat-desc">{part.detail}</div>
				</div>
			{/each}
			<div class="stat py-3 px-4">
				<div class="stat-title text-xs">{m.statsSeatsSupervisors()}</div>
				<div class="stat-value text-2xl text-base-content/70">{number(supervisors.total)}</div>
				<div class="stat-desc">
					{m.statsSeatsSupervisorsDetail({ attending: number(supervisors.plansAttendance) })}
				</div>
			</div>
		</div>

		{#if chartData.length > 0}
			<div class="mt-3">
				<StackedBarChart data={chartData} height="40px" showPercentage={true} />
			</div>
		{/if}

		<p class="text-sm text-base-content/70 mt-2">
			{m.statsSeatsOnSite({
				people: number(seats.total + supervisors.plansAttendance),
				seats: number(seats.total),
				supervisors: number(supervisors.plansAttendance)
			})}
		</p>
	</div>
</section>
