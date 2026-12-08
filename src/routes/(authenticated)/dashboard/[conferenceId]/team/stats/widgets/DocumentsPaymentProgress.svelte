<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { GaugeChart, StackedBarChart, BarChart } from '#lib/components/charts/echarts/index';
	import { client } from '#lib/api/rumbleClient/client';
	import { statsQueryFilter } from '../stats.svelte';

	let { conferenceId }: { conferenceId: string } = $props();

	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId, filter: statsQueryFilter() },
			documentsPaymentProgress: {
				maxParticipants: true,
				documentsDone: true,
				documentsPending: true,
				documentsProblem: true,
				documentsPercentage: true,
				paymentDone: true,
				paymentPending: true,
				paymentProblem: true,
				paymentPercentage: true,
				bothComplete: true,
				documentsOnlyComplete: true,
				paymentOnlyComplete: true,
				neitherComplete: true
			}
		})
	);
	const progress = $derived(stats.documentsPaymentProgress);

	// Postal status breakdown
	const postalData = $derived([
		{
			name: m.statusDone(),
			value: progress.documentsDone,
			color: '#22c55e'
		},
		{
			name: m.statusPending(),
			value: progress.documentsPending,
			color: '#f59e0b'
		},
		{
			name: m.statusProblem(),
			value: progress.documentsProblem,
			color: '#ef4444'
		}
	]);

	// Payment status breakdown
	const paymentData = $derived([
		{
			name: m.statusDone(),
			value: progress.paymentDone,
			color: '#22c55e'
		},
		{
			name: m.statusPending(),
			value: progress.paymentPending,
			color: '#f59e0b'
		},
		{
			name: m.statusProblem(),
			value: progress.paymentProblem,
			color: '#ef4444'
		}
	]);

	// Completion matrix data
	const completionLabels = $derived([
		m.statsNeitherComplete(),
		m.statsPostalOnlyComplete(),
		m.statsPaymentOnlyComplete(),
		m.statsBothComplete()
	]);

	const completionValues = $derived([
		progress.neitherComplete,
		progress.documentsOnlyComplete,
		progress.paymentOnlyComplete,
		progress.bothComplete
	]);
</script>

<section class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12 xl:col-span-6">
	<div class="card-body p-4">
		<h2 class="card-title text-base font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-clipboard-text text-base-content/70"></i>
			{m.statsPostalPaymentProgress()}
		</h2>

		<p class="text-sm text-base-content/70">
			{m.statsProgressDescription({ max: progress.maxParticipants })}
		</p>

		<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
			<!-- Postal Progress -->
			<div>
				<h3 class="mb-2 text-center text-sm font-medium">
					<i aria-hidden="true" class="ph-duotone ph-envelope mr-1"></i>
					{m.postalRegistration()}
				</h3>
				<GaugeChart
					value={progress.documentsPercentage}
					name={m.statusDone()}
					height="150px"
					color="#22c55e"
				/>
				<div class="mt-2">
					<StackedBarChart
						data={postalData}
						height="30px"
						showLabels={true}
						showPercentage={true}
					/>
				</div>
				<div class="mt-2 flex justify-center gap-4 text-xs">
					<span class="flex items-center gap-1">
						<span class="inline-block h-2 w-2 rounded-full bg-success"></span>
						{progress.documentsDone}
					</span>
					<span class="flex items-center gap-1">
						<span class="inline-block h-2 w-2 rounded-full bg-warning"></span>
						{progress.documentsPending}
					</span>
					<span class="flex items-center gap-1">
						<span class="inline-block h-2 w-2 rounded-full bg-error"></span>
						{progress.documentsProblem}
					</span>
				</div>
			</div>

			<!-- Payment Progress -->
			<div>
				<h3 class="mb-2 text-center text-sm font-medium">
					<i aria-hidden="true" class="ph-duotone ph-credit-card mr-1"></i>
					{m.payment()}
				</h3>
				<GaugeChart
					value={progress.paymentPercentage}
					name={m.statusDone()}
					height="150px"
					color="#22c55e"
				/>
				<div class="mt-2">
					<StackedBarChart
						data={paymentData}
						height="30px"
						showLabels={true}
						showPercentage={true}
					/>
				</div>
				<div class="mt-2 flex justify-center gap-4 text-xs">
					<span class="flex items-center gap-1">
						<span class="inline-block h-2 w-2 rounded-full bg-success"></span>
						{progress.paymentDone}
					</span>
					<span class="flex items-center gap-1">
						<span class="inline-block h-2 w-2 rounded-full bg-warning"></span>
						{progress.paymentPending}
					</span>
					<span class="flex items-center gap-1">
						<span class="inline-block h-2 w-2 rounded-full bg-error"></span>
						{progress.paymentProblem}
					</span>
				</div>
			</div>
		</div>

		<!-- Completion Matrix -->
		<div class="mt-4">
			<h3 class="mb-2 text-center text-sm font-medium">
				<i aria-hidden="true" class="ph-duotone ph-squares-four mr-1"></i>
				{m.statsCompletionMatrix()}
			</h3>
			<BarChart
				labels={completionLabels}
				values={completionValues}
				height="200px"
				yAxisName={m.statsParticipants()}
			/>
		</div>
	</div>
</section>
