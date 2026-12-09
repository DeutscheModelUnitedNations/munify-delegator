<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { getSelectedHistoryEntry, statsQueryFilter } from '../stats.svelte';
	import StatsDesc from './StatsDesc.svelte';
	import { PieChart } from '#lib/components/charts/echarts/index';
	import PaperStatusBar from '#lib/components/paper/PaperStatusBar.svelte';
	import { SUBMITTED_PAPER_STATUSES, paperTypeLook } from '#lib/helpers/paperLooks';

	let { conferenceId }: { conferenceId: string } = $props();

	const stats = $derived(
		await client.query.getConferenceStatistics({
			__args: { conferenceId, filter: statsQueryFilter() },
			paperStats: {
				total: true,
				byType: { positionPaper: true, workingPaper: true, introductionPaper: true },
				byStatus: {
					draft: true,
					submitted: true,
					revised: true,
					changesRequested: true,
					accepted: true
				},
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
	const typeChartData = $derived(
		(
			[
				['POSITION_PAPER', paperStats.byType.positionPaper],
				['WORKING_PAPER', paperStats.byType.workingPaper],
				['INTRODUCTION_PAPER', paperStats.byType.introductionPaper]
			] as const
		).map(([type, value]) => {
			const look = paperTypeLook(type);
			return { name: look.label, value, color: look.chart };
		})
	);

	// Papers per status, in the paper hub's status bar
	const statusCounts = $derived({
		DRAFT: paperStats.byStatus.draft,
		SUBMITTED: paperStats.byStatus.submitted,
		REVISED: paperStats.byStatus.revised,
		CHANGES_REQUESTED: paperStats.byStatus.changesRequested,
		ACCEPTED: paperStats.byStatus.accepted
	});

	let byCommitteeOpen = $state(false);
</script>

<!-- Hidden entirely while there is nothing to show. -->
{#if paperStats.total > 0}
	<section class="card border border-base-300 bg-base-200 col-span-2 md:col-span-12 xl:col-span-12">
		<div class="card-body p-4">
			<h2 class="card-title text-base font-semibold">
				<i aria-hidden="true" class="ph-duotone ph-file-text text-base-content/70"></i>
				{m.statsPaperOverview()}
			</h2>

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
						<PaperStatusBar
							counts={statusCounts}
							statuses={[...SUBMITTED_PAPER_STATUSES, 'DRAFT']}
							legend="counts"
						/>
					{:else}
						<p class="text-base-content/50 text-sm">{m.noDataAvailable()}</p>
					{/if}
				</div>
			</div>

			<!-- Committee breakdown (collapsible) -->
			{#if paperStats.byCommittee.length > 0}
				<div
					class="collapse collapse-arrow border border-base-300 mt-3 {byCommitteeOpen
						? 'collapse-open'
						: ''}"
				>
					<button
						type="button"
						class="collapse-title w-full cursor-pointer py-2 min-h-0 text-left text-sm font-medium"
						aria-expanded={byCommitteeOpen}
						onclick={() => (byCommitteeOpen = !byCommitteeOpen)}
					>
						{m.statsPapersByCommittee()}
					</button>
					<div class="collapse-content">
						<div class="grid grid-cols-2 md:grid-cols-4 gap-2">
							{#each paperStats.byCommittee.toSorted((a, b) => b.count - a.count) as committee (committee.committeeId)}
								<div class="flex items-center gap-2 p-2 bg-base-200 rounded-field">
									<span class="badge badge-primary badge-sm">{committee.abbreviation}</span>
									<span class="text-sm font-semibold">{committee.count}</span>
								</div>
							{/each}
						</div>
					</div>
				</div>
			{/if}
		</div>
	</section>
{/if}
