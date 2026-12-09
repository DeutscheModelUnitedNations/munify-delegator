<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { PaperstatusEnum, PapertypeEnum } from '#lib/api/rumbleClient/client';
	import type { EChartsOption, TooltipComponentFormatterCallbackParams } from 'echarts';
	import BarChart from '#lib/components/charts/echarts/BarChart.svelte';
	import MultiSeriesBarChart from '#lib/components/charts/echarts/MultiSeriesBarChart.svelte';
	import GaugeChart from '#lib/components/charts/echarts/GaugeChart.svelte';
	import EChartsBase from '#lib/components/charts/echarts/EChartsBase.svelte';
	import { committeeTooltip } from './paperStatsCharts';
	import {
		PAPER_TYPES,
		SUBMITTED_PAPER_STATUSES,
		paperStatusLook,
		paperTypeLook
	} from '#lib/helpers/paperLooks';

	interface Paper {
		type: PapertypeEnum;
		status: PaperstatusEnum;
		versions: Array<{ reviews: Array<{ id: string }> }>;
	}

	interface CommitteeWithPapers {
		name: string;
		abbreviation: string;
		papers: Paper[];
	}

	interface Props {
		allPapers: Paper[];
		committeesWithPapers: CommitteeWithPapers[];
	}

	let { allPapers, committeesWithPapers }: Props = $props();

	// Helper to check if a paper has any reviews
	const paperHasReviews = (paper: Paper): boolean => {
		return paper.versions?.some((v) => v.reviews?.length > 0) ?? false;
	};

	// Detailed statistics
	let detailedStats = $derived.by(() => {
		const withReviews = allPapers.filter((p) => paperHasReviews(p)).length;
		const withoutReviews = allPapers.filter((p) => !paperHasReviews(p)).length;
		const accepted = allPapers.filter((p) => p.status === 'ACCEPTED').length;
		const total = allPapers.length;

		// Acceptance rate excludes drafts
		const nonDraftPapers = allPapers.filter((p) => p.status !== 'DRAFT');
		const acceptanceRate =
			nonDraftPapers.length > 0 ? Math.round((accepted / nonDraftPapers.length) * 100) : 0;

		// Review progress: papers with at least one review
		const reviewProgress = total > 0 ? Math.round((withReviews / total) * 100) : 0;

		return {
			total,
			withReviews,
			withoutReviews,
			accepted,
			acceptanceRate,
			reviewProgress,
			nonDraftCount: nonDraftPapers.length
		};
	});

	// Papers by type chart data
	let papersByTypeData = $derived({
		labels: PAPER_TYPES.map((type) => paperTypeLook(type).label),
		values: PAPER_TYPES.map((type) => allPapers.filter((p) => p.type === type).length)
	});

	// Status by type (stacked bar) chart data
	let statusByTypeData = $derived({
		labels: SUBMITTED_PAPER_STATUSES.map((status) => paperStatusLook(status).label),
		series: PAPER_TYPES.map((type) => ({
			name: paperTypeLook(type).label,
			data: SUBMITTED_PAPER_STATUSES.map(
				(status) => allPapers.filter((p) => p.type === type && p.status === status).length
			),
			color: paperTypeLook(type).chart
		}))
	});

	// Committee breakdown with grouped stacked bar chart
	let committeeChartOptions = $derived.by<EChartsOption>(() => {
		// Sort committees by total paper count descending
		const sortedCommittees = [...committeesWithPapers]
			.map((c) => ({
				...c,
				totalCount: c.papers.length
			}))
			.filter((c) => c.totalCount > 0)
			.sort((a, b) => b.totalCount - a.totalCount);

		// Filter to only committees with position/working papers (exclude NSA with only introduction papers)
		const filteredCommittees = sortedCommittees.filter((c) =>
			c.papers.some((p) => p.type === 'POSITION_PAPER' || p.type === 'WORKING_PAPER')
		);

		const labels = filteredCommittees.map((c) => c.abbreviation);
		const statuses = SUBMITTED_PAPER_STATUSES;
		const types = ['POSITION_PAPER', 'WORKING_PAPER'] as const;
		const statusLabel = (status: PaperstatusEnum) => paperStatusLook(status).label;
		const typeLabel = (type: PapertypeEnum) => paperTypeLook(type).label;

		// Opacity values to distinguish paper types visually
		const typeOpacity: Record<string, number> = {
			POSITION_PAPER: 1,
			WORKING_PAPER: 0.7
		};

		// Create series for each combination of type and status
		// This creates grouped stacked bars: each paper type stacked separately
		const series = types.flatMap((type) =>
			statuses.map((status) => ({
				name: `${typeLabel(type)} - ${statusLabel(status)}`,
				type: 'bar' as const,
				stack: type, // Group by paper type
				data: filteredCommittees.map(
					(c) => c.papers.filter((p) => p.type === type && p.status === status).length
				),
				itemStyle: {
					color: paperStatusLook(status).chart,
					opacity: typeOpacity[type]
				},
				label: {
					show: false
				},
				emphasis: {
					focus: 'series' as const
				}
			}))
		);

		return {
			tooltip: {
				trigger: 'axis',
				axisPointer: {
					type: 'shadow'
				},
				formatter: (params: TooltipComponentFormatterCallbackParams) =>
					committeeTooltip({ params, typeLabels: types.map(typeLabel) })
			},
			legend: {
				bottom: 0,
				type: 'scroll',
				data: [
					// Only show status legend items (not all combinations)
					...statuses.map((status) => ({
						name: `${typeLabel('POSITION_PAPER')} - ${statusLabel(status)}`,
						icon: 'roundRect'
					}))
				],
				formatter: (name: string) => {
					// Show only the status part in legend
					return name.split(' - ')[1] || name;
				},
				selectedMode: false
			},
			grid: {
				left: '3%',
				right: '4%',
				bottom: 60,
				top: 30,
				containLabel: true
			},
			xAxis: {
				type: 'value'
			},
			yAxis: {
				type: 'category',
				data: labels,
				axisLabel: {
					interval: 0
				}
			},
			series
		};
	});

	// Calculate chart height based on number of committees (excluding NSA)
	let committeeChartHeight = $derived(
		`${Math.max(200, committeesWithPapers.filter((c) => c.papers.some((p) => p.type === 'POSITION_PAPER' || p.type === 'WORKING_PAPER')).length * 50)}px`
	);

	// Check if there are any committees with position/working papers to show
	let hasCommitteesToShow = $derived(
		committeesWithPapers.some((c) =>
			c.papers.some((p) => p.type === 'POSITION_PAPER' || p.type === 'WORKING_PAPER')
		)
	);
</script>

<div class="card bg-base-200 border border-base-300 p-4">
	<div class="flex items-center gap-3 mb-4">
		<i aria-hidden="true" class="ph-duotone ph-chart-pie text-primary text-xl"></i>
		<h3 class="font-semibold">{m.statsDetailedPaperStatistics()}</h3>
	</div>

	<!-- Summary Stats Row -->
	<div class="stats stats-vertical sm:stats-horizontal shadow w-full mb-4">
		<div class="stat">
			<div class="stat-figure text-primary">
				<i aria-hidden="true" class="ph-duotone ph-file-text text-2xl"></i>
			</div>
			<div class="stat-title">{m.statsPaperTotal()}</div>
			<div class="stat-value text-primary">{detailedStats.total}</div>
		</div>

		<div class="stat">
			<div class="stat-figure text-info">
				<i aria-hidden="true" class="ph-duotone ph-chats text-2xl"></i>
			</div>
			<div class="stat-title">{m.statsPapersWithReviews()}</div>
			<div class="stat-value text-info">{detailedStats.withReviews}</div>
		</div>

		<div class="stat">
			<div class="stat-figure text-warning">
				<i aria-hidden="true" class="ph-duotone ph-chat-slash text-2xl"></i>
			</div>
			<div class="stat-title">{m.statsPapersWithoutReviews()}</div>
			<div class="stat-value text-warning">{detailedStats.withoutReviews}</div>
		</div>

		<div class="stat">
			<div class="stat-figure text-success">
				<i aria-hidden="true" class="ph-duotone ph-check-circle text-2xl"></i>
			</div>
			<div class="stat-title">{m.statsAcceptedPapers()}</div>
			<div class="stat-value text-success">{detailedStats.accepted}</div>
		</div>
	</div>

	<!-- Progress Gauges Row -->
	<div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
		<!-- Review Progress Gauge -->
		<div class="bg-base-100 rounded-box p-4 border border-base-300">
			<h4 class="text-sm font-medium text-center mb-2">{m.statsReviewProgress()}</h4>
			<GaugeChart
				value={detailedStats.reviewProgress}
				name={m.statsPapersWithReviews()}
				height="150px"
			/>
			<p class="text-xs text-center text-base-content/60 mt-1">
				{detailedStats.withReviews} / {detailedStats.total}
			</p>
		</div>

		<!-- Acceptance Rate Gauge -->
		<div class="bg-base-100 rounded-box p-4 border border-base-300">
			<h4 class="text-sm font-medium text-center mb-2">{m.statsAcceptanceRate()}</h4>
			<GaugeChart
				value={detailedStats.acceptanceRate}
				name={m.statsAcceptedPapers()}
				height="150px"
			/>
			<p class="text-xs text-center text-base-content/60 mt-1">
				{detailedStats.accepted} / {detailedStats.nonDraftCount}
			</p>
		</div>
	</div>

	<!-- Paper Statistics Charts (moved from top section) -->
	<div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
		<!-- Papers by Type -->
		<div class="bg-base-100 rounded-box p-3 border border-base-300">
			<h5 class="text-xs font-medium text-base-content/70 mb-2">{m.statsPapersByType()}</h5>
			<BarChart
				labels={papersByTypeData.labels}
				values={papersByTypeData.values}
				height="180px"
				showValues={true}
			/>
		</div>
		<!-- Status by Type (Stacked) -->
		<div class="bg-base-100 rounded-box p-3 border border-base-300">
			<h5 class="text-xs font-medium text-base-content/70 mb-2">{m.statsPapersByStatus()}</h5>
			<MultiSeriesBarChart
				labels={statusByTypeData.labels}
				series={statusByTypeData.series}
				height="180px"
				stacked={true}
				showValues={true}
				showLegend={true}
			/>
		</div>
	</div>

	<!-- Committee Breakdown (grouped stacked horizontal bar chart) -->
	{#if hasCommitteesToShow}
		<div class="bg-base-100 rounded-box p-3 border border-base-300">
			<h5 class="text-xs font-medium text-base-content/70 mb-2">
				<i aria-hidden="true" class="ph-duotone ph-tree-structure mr-2"></i>
				{m.statsPapersByCommittee()}
			</h5>
			<!-- Legend explanation -->
			<div class="flex flex-wrap gap-3 text-xs text-base-content/70 mb-3">
				{#each SUBMITTED_PAPER_STATUSES as status (status)}
					{@const look = paperStatusLook(status)}
					<span class="flex items-center gap-1">
						<span class="inline-block w-3 h-3 rounded-field" style="background-color: {look.chart}"
						></span>
						{look.label}
					</span>
				{/each}
				<span class="text-base-content/50">|</span>
				<span class="flex items-center gap-1">
					<span class="inline-block w-3 h-3 rounded-field bg-base-content"></span>
					{paperTypeLook('POSITION_PAPER').label}
				</span>
				<span class="flex items-center gap-1">
					<span class="inline-block w-3 h-3 rounded-field bg-base-content/70"></span>
					{paperTypeLook('WORKING_PAPER').label}
				</span>
			</div>
			<EChartsBase options={committeeChartOptions} height={committeeChartHeight} notMerge={true} />
		</div>
	{/if}
</div>
