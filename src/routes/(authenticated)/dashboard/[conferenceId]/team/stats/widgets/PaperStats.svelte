<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { getSelectedHistoryEntry, statsQueryFilter } from '../stats.svelte';
	import StatsDesc from './StatsDesc.svelte';
	import { PieChart, StackedBarChart } from '#lib/components/charts/echarts/index';

	let {
		conferenceId,
		part
	}: {
		conferenceId: string;
		/** The figures and charts, or the papers per committee: two chapters of the papers' page */
		part: 'summary' | 'committees';
	} = $props();

	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId, filter: statsQueryFilter() },
			paperStats: {
				total: true,
				byType: { positionPaper: true, workingPaper: true, introductionPaper: true },
				byStatus: { draft: true, submitted: true, changesRequested: true, accepted: true },
				withReviews: true,
				withoutReviews: true,
				byCommittee: { committeeId: true, abbreviation: true, count: true }
			}
		})
	);
	const paperStats = $derived(stats.paperStats);

	// Get historical data for comparison
	let selectedHistory = $derived(getSelectedHistoryEntry());

	// Historical paper stats (may be undefined for old history entries)
	let historicPaperStats = $derived(selectedHistory?.stats.paperStats);

	// Pie chart data for paper types
	const typeChartData = $derived.by(() => [
		{
			name: m.paperTypePositionPaper(),
			value: paperStats.byType.positionPaper,
			color: '#3b82f6'
		},
		{ name: m.paperTypeWorkingPaper(), value: paperStats.byType.workingPaper, color: '#8b5cf6' },
		{
			name: m.paperTypeIntroductionPaper(),
			value: paperStats.byType.introductionPaper,
			color: '#f59e0b'
		}
	]);

	// Stacked bar for status distribution (matching PaperHub colors)
	const statusChartData = $derived.by(() => [
		{
			name: m.paperStatusSubmitted(),
			value: paperStats.byStatus.submitted,
			color: '#facc15'
		}, // warning
		{
			name: m.paperStatusChangesRequested(),
			value: paperStats.byStatus.changesRequested,
			color: '#f87171'
		}, // error
		{
			name: m.paperStatusAccepted(),
			value: paperStats.byStatus.accepted,
			color: '#4ade80'
		}, // success
		{ name: m.paperStatusDraft(), value: paperStats.byStatus.draft, color: '#9ca3af' } // gray
	]);

	const byCommittee = $derived(paperStats.byCommittee.toSorted((a, b) => b.count - a.count));
</script>

{#if part === 'summary'}
	<section class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12">
		<div class="card-body p-4">
			<h2 class="card-title text-base font-semibold">
				<i aria-hidden="true" class="ph-duotone ph-file-text text-base-content/70"></i>
				{m.statsPaperOverview()}
			</h2>
			{#if paperStats.total === 0}
				<p class="text-base-content/60 text-sm">{m.noDataAvailable()}</p>
			{:else}
				<!-- Stats row with historical comparison -->
				<div class="stats stats-vertical sm:stats-horizontal w-full max-sm:grid-cols-2">
					<div class="stat py-3 px-4">
						<div class="stat-title text-xs">{m.statsPaperTotal()}</div>
						<div class="stat-value text-2xl">{paperStats.total}</div>
						<StatsDesc currentValue={paperStats.total} historicValue={historicPaperStats?.total} />
					</div>
					<div class="stat py-3 px-4">
						<div class="stat-title text-xs">{m.statsPapersWithReviews()}</div>
						<div class="stat-value text-2xl text-success">{paperStats.withReviews}</div>
						<StatsDesc
							currentValue={paperStats.withReviews}
							historicValue={historicPaperStats?.withReviews}
						/>
					</div>
					<div class="stat py-3 px-4">
						<div class="stat-title text-xs">{m.statsPapersWithoutReviews()}</div>
						<div class="stat-value text-2xl text-warning">{paperStats.withoutReviews}</div>
						<StatsDesc
							currentValue={paperStats.withoutReviews}
							historicValue={historicPaperStats?.withoutReviews}
						/>
					</div>
					<div class="stat py-3 px-4">
						<div class="stat-title text-xs">{m.paperStatusAccepted()}</div>
						<div class="stat-value text-2xl text-success">{paperStats.byStatus.accepted}</div>
						<StatsDesc
							currentValue={paperStats.byStatus.accepted}
							historicValue={historicPaperStats?.byStatus.accepted}
						/>
					</div>
				</div>

				<!-- Charts row -->
				<div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
					<!-- Paper types pie chart -->
					<div>
						<h3 class="text-sm font-semibold mb-2">{m.statsPapersByType()}</h3>
						{#if paperStats.total > 0}
							<PieChart data={typeChartData} height="180px" donut={true} showLegend={true} />
						{:else}
							<p class="text-base-content/50 text-sm">{m.noDataAvailable()}</p>
						{/if}
					</div>

					<!-- Status distribution bar -->
					<div>
						<h3 class="text-sm font-semibold mb-2">{m.statsPapersByStatus()}</h3>
						{#if paperStats.total > 0}
							<StackedBarChart data={statusChartData} height="40px" showPercentage={true} />
							<!-- Legend -->
							<div class="flex flex-wrap gap-3 text-xs text-base-content/70 mt-2">
								<span class="flex items-center gap-1">
									<span class="inline-block w-3 h-3 bg-warning rounded-field"></span>
									{m.paperStatusSubmitted()} ({paperStats.byStatus.submitted})
								</span>
								<span class="flex items-center gap-1">
									<span class="inline-block w-3 h-3 bg-error rounded-field"></span>
									{m.paperStatusChangesRequested()} ({paperStats.byStatus.changesRequested})
								</span>
								<span class="flex items-center gap-1">
									<span class="inline-block w-3 h-3 bg-success rounded-field"></span>
									{m.paperStatusAccepted()} ({paperStats.byStatus.accepted})
								</span>
								<span class="flex items-center gap-1">
									<span class="inline-block w-3 h-3 bg-base-300 rounded-field"></span>
									{m.paperStatusDraft()} ({paperStats.byStatus.draft})
								</span>
							</div>
						{:else}
							<p class="text-base-content/50 text-sm">{m.noDataAvailable()}</p>
						{/if}
					</div>
				</div>
			{/if}
		</div>
	</section>
{:else}
	<section class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12">
		<div class="card-body p-4">
			<h2 class="card-title text-base font-semibold">
				<i aria-hidden="true" class="ph-duotone ph-users-three text-base-content/70"></i>
				{m.statsPapersByCommittee()}
			</h2>
			{#if byCommittee.length === 0}
				<p class="text-base-content/60 text-sm">{m.noDataAvailable()}</p>
			{:else}
				<div class="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-6">
					{#each byCommittee as committee (committee.committeeId)}
						<div class="bg-base-100 rounded-field flex items-center gap-2 p-2">
							<span class="badge badge-primary badge-sm">{committee.abbreviation}</span>
							<span class="text-sm font-semibold">{committee.count}</span>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</section>
{/if}
