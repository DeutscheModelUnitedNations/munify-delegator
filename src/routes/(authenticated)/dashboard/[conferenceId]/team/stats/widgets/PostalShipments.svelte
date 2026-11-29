<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import {
		BarChart,
		MultiSeriesBarChart,
		StackedBarChart
	} from '#lib/components/charts/echarts/index';
	import { POSTAL_LOST_VIEW_ID } from '#lib/dataGrid/tables/presetViews';
	import { dayLabel, transitBucketLabel } from './shipmentLabels';

	/**
	 * Where the postal documents are: not sent, on their way, possibly lost, arrived; how long post
	 * takes and what came in when. Current figures, not those of the nightly views.
	 */
	let { conferenceId }: { conferenceId: string } = $props();

	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId },
			postalShipments: {
				expected: true,
				notSent: true,
				inTransit: true,
				possiblyLost: true,
				arrived: true,
				arrivedAfterReport: true,
				arrivedWithoutReport: true,
				reportedBySupervisor: true,
				lostAfterDays: true,
				medianTransitDays: true,
				transitDays: { bucket: true, count: true },
				waitingDays: { bucket: true, count: true },
				timeline: { date: true, sent: true, arrived: true }
			}
		})
	);
	const shipments = $derived(stats.postalShipments);

	const tiles = $derived([
		{ label: m.postalShipmentNotSent(), value: shipments.notSent, color: '' },
		{ label: m.postalShipmentInTransit(), value: shipments.inTransit, color: 'text-info' },
		{
			label: m.postalShipmentPossiblyLost(),
			value: shipments.possiblyLost,
			color: shipments.possiblyLost > 0 ? 'text-warning' : ''
		},
		{ label: m.postalShipmentArrived(), value: shipments.arrived, color: 'text-success' }
	]);
	const split = $derived([
		{ name: m.postalShipmentArrived(), value: shipments.arrived, color: '#22c55e' },
		{ name: m.postalShipmentInTransit(), value: shipments.inTransit, color: '#3b82f6' },
		{ name: m.postalShipmentPossiblyLost(), value: shipments.possiblyLost, color: '#f59e0b' },
		{ name: m.postalShipmentNotSent(), value: shipments.notSent, color: '#9ca3af' }
	]);
	const timelineLabels = $derived(shipments.timeline.map((day) => dayLabel(day.date, getLocale())));
	const timelineSeries = $derived([
		{
			name: m.statsPostalSentPerDay(),
			data: shipments.timeline.map((day) => day.sent),
			color: '#3b82f6'
		},
		{
			name: m.statsPostalArrivedPerDay(),
			data: shipments.timeline.map((day) => day.arrived),
			color: '#22c55e'
		}
	]);
	const median = $derived(
		shipments.medianTransitDays === null || shipments.medianTransitDays === undefined
			? m.statsNoValueYet()
			: m.statsDays({ days: shipments.medianTransitDays.toLocaleString(getLocale()) })
	);
</script>

<section
	class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12 xl:col-span-6"
	id="postal-shipments"
	data-tour="team.stats.postal-shipments"
>
	<div class="card-body p-4">
		<h2 class="card-title text-base font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-truck text-base-content/70"></i>
			{m.statsPostalShipments()}
		</h2>
		<p class="text-sm text-base-content/70">
			{m.statsPostalShipmentsDescription({
				expected: shipments.expected,
				days: shipments.lostAfterDays
			})}
		</p>

		<div class="stats stats-vertical bg-base-100 sm:stats-horizontal">
			{#each tiles as tile (tile.label)}
				<div class="stat px-4 py-3">
					<div class="stat-title text-xs">{tile.label}</div>
					<div class="stat-value text-2xl {tile.color}">{tile.value}</div>
				</div>
			{/each}
		</div>

		<StackedBarChart data={split} height="30px" showLabels={true} showPercentage={true} />

		<dl class="grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
			<div class="rounded-box bg-base-100 p-3">
				<dt class="text-base-content/70">{m.statsMedianTransit()}</dt>
				<dd class="text-lg font-semibold">{median}</dd>
			</div>
			<div class="rounded-box bg-base-100 p-3">
				<dt class="text-base-content/70">{m.statsReportedBySupervisor()}</dt>
				<dd class="text-lg font-semibold">{shipments.reportedBySupervisor}</dd>
			</div>
			<div class="rounded-box bg-base-100 p-3">
				<dt class="text-base-content/70">{m.statsArrivedWithoutReport()}</dt>
				<dd class="text-lg font-semibold">{shipments.arrivedWithoutReport}</dd>
			</div>
		</dl>

		<div>
			<h3 class="mb-2 text-sm font-medium">
				<i aria-hidden="true" class="ph-duotone ph-calendar-dots mr-1"></i>
				{m.statsPostalTimeline()}
			</h3>
			<MultiSeriesBarChart
				labels={timelineLabels}
				series={timelineSeries}
				stacked={false}
				height="220px"
			/>
		</div>

		<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
			<div>
				<h3 class="mb-2 text-sm font-medium">{m.statsTransitDays()}</h3>
				<BarChart
					labels={shipments.transitDays.map((bucket) => transitBucketLabel(bucket.bucket))}
					values={shipments.transitDays.map((bucket) => bucket.count)}
					height="180px"
					color="#22c55e"
				/>
			</div>
			<div>
				<h3 class="mb-2 text-sm font-medium">{m.statsWaitingDays()}</h3>
				<BarChart
					labels={shipments.waitingDays.map((bucket) => transitBucketLabel(bucket.bucket))}
					values={shipments.waitingDays.map((bucket) => bucket.count)}
					height="180px"
					color="#3b82f6"
				/>
			</div>
		</div>

		<div class="flex flex-wrap gap-2">
			{#if shipments.possiblyLost > 0}
				<a
					class="btn btn-sm btn-warning btn-soft"
					href={resolve(`dashboard/${conferenceId}/team/participants?view=${POSTAL_LOST_VIEW_ID}`)}
				>
					<i aria-hidden="true" class="ph-duotone ph-warning"></i>
					{m.postalShowPossiblyLost({ count: shipments.possiblyLost })}
				</a>
			{/if}
			<a
				class="btn btn-sm btn-ghost"
				href={resolve('/(authenticated)/dashboard/[conferenceId]/team/postal-registration', {
					conferenceId
				})}
			>
				<i aria-hidden="true" class="ph-duotone ph-envelope-open"></i>
				{m.postalRegistration()}
			</a>
		</div>
	</div>
</section>
