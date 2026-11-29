<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import { formatMoney } from '#lib/helpers/paymentFormat';
	import { BarChart, MultiSeriesBarChart } from '#lib/components/charts/echarts/index';
	import { dayLabel, transitBucketLabel } from './shipmentLabels';

	/**
	 * The money on its way: transfers said to be made and not received, those overdue, how long
	 * transfers take and how much was reported and received when. Current figures.
	 */
	let { conferenceId }: { conferenceId: string } = $props();

	const [stats, conference] = $derived(
		await Promise.all([
			client.query.getConferenceStatistics({
				__args: { conferenceId },
				paymentTransfers: {
					inTransitCount: true,
					inTransitAmount: true,
					inTransitPeople: true,
					overdueCount: true,
					overdueAmount: true,
					overdueAfterDays: true,
					unreportedCount: true,
					unreportedAmount: true,
					receivedAmount: true,
					medianTransferDays: true,
					transferDays: { bucket: true, count: true },
					timeline: { date: true, reported: true, received: true }
				}
			}),
			client.query.conference({ __args: { id: conferenceId }, currency: true })
		])
	);
	const transfers = $derived(stats.paymentTransfers);
	const money = (amount: number) =>
		formatMoney({ amount, currency: conference.currency ?? 'EUR', locale: getLocale() });

	const tiles = $derived([
		{
			label: m.statsMoneyInTransit(),
			value: money(transfers.inTransitAmount),
			detail: m.statsTransfersFor({
				count: transfers.inTransitCount,
				people: transfers.inTransitPeople
			}),
			color: 'text-info'
		},
		{
			label: m.statsMoneyOverdue({ days: transfers.overdueAfterDays }),
			value: money(transfers.overdueAmount),
			detail: m.statsTransferCount({ count: transfers.overdueCount }),
			color: transfers.overdueCount > 0 ? 'text-warning' : ''
		},
		{
			label: m.statsMoneyUnreported(),
			value: money(transfers.unreportedAmount),
			detail: m.statsTransferCount({ count: transfers.unreportedCount }),
			color: ''
		},
		{
			label: m.statsMoneyReceived(),
			value: money(transfers.receivedAmount),
			detail: '',
			color: 'text-success'
		}
	]);
	const timelineSeries = $derived([
		{
			name: m.statsMoneyReportedPerDay(),
			data: transfers.timeline.map((day) => day.reported),
			color: '#3b82f6'
		},
		{
			name: m.statsMoneyReceivedPerDay(),
			data: transfers.timeline.map((day) => day.received),
			color: '#22c55e'
		}
	]);
	const median = $derived(
		transfers.medianTransferDays === null || transfers.medianTransferDays === undefined
			? m.statsNoValueYet()
			: m.statsDays({ days: transfers.medianTransferDays.toLocaleString(getLocale()) })
	);
</script>

<section
	class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12 xl:col-span-6"
	id="payment-transfers"
	data-tour="team.stats.payment-transfers"
>
	<div class="card-body p-4">
		<h2 class="card-title text-base font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-hand-coins text-base-content/70"></i>
			{m.statsPaymentTransfers()}
		</h2>
		<p class="text-sm text-base-content/70">{m.statsPaymentTransfersDescription()}</p>

		<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
			{#each tiles as tile (tile.label)}
				<div class="rounded-box bg-base-100 p-3">
					<div class="text-base-content/70 text-xs">{tile.label}</div>
					<div class="text-xl font-semibold {tile.color}">{tile.value}</div>
					{#if tile.detail}
						<div class="text-base-content/70 text-xs">{tile.detail}</div>
					{/if}
				</div>
			{/each}
		</div>

		<p class="text-sm">
			<span class="text-base-content/70">{m.statsMedianTransfer()}:</span>
			<span class="font-semibold">{median}</span>
		</p>

		<div>
			<h3 class="mb-2 text-sm font-medium">
				<i aria-hidden="true" class="ph-duotone ph-calendar-dots mr-1"></i>
				{m.statsPaymentTimeline()}
			</h3>
			<MultiSeriesBarChart
				labels={transfers.timeline.map((day) => dayLabel(day.date, getLocale()))}
				series={timelineSeries}
				stacked={false}
				height="220px"
			/>
		</div>

		<div>
			<h3 class="mb-2 text-sm font-medium">{m.statsTransferDays()}</h3>
			<BarChart
				labels={transfers.transferDays.map((bucket) => transitBucketLabel(bucket.bucket))}
				values={transfers.transferDays.map((bucket) => bucket.count)}
				height="180px"
				color="#22c55e"
			/>
		</div>

		<div class="flex flex-wrap gap-2">
			<a
				class="btn btn-sm btn-ghost"
				href={resolve('/(authenticated)/dashboard/[conferenceId]/team/payments', { conferenceId })}
			>
				<i aria-hidden="true" class="ph-duotone ph-bank"></i>
				{m.payment()}
			</a>
		</div>
	</div>
</section>
