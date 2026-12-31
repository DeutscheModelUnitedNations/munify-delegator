<script lang="ts">
	import { LIST_LIMITS } from '#lib/api/listLimits';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { groupPapersByCommittee } from '#lib/helpers/papersByCommittee';
	import { client } from '#lib/api/rumbleClient/client';
	import Bar3DChart from '#lib/components/charts/echarts/Bar3DChart.svelte';
	import ChartDataTable from '#lib/components/charts/ChartDataTable.svelte';
	import {
		TIMELINE_STATUSES,
		paperTimelineChart,
		paperTimelineTable,
		type TimelineStatus
	} from './paperTimeline';

	// Where each committee's papers stood week by week: the review backlog shows as the yellow
	// share of a committee's column, and how it was worked off going back in time.
	let { conferenceId }: { conferenceId: string } = $props();

	const papers = $derived(
		await client.query.findAgendaItemPapers({
			__args: { conferenceId },
			agendaItem: { id: true, committee: { id: true, abbreviation: true } },
			versions: {
				__args: { limit: LIST_LIMITS.paperVersions },
				createdAt: true,
				status: true,
				reviews: {
					__args: { limit: LIST_LIMITS.versionReviews },
					createdAt: true,
					statusBefore: true,
					statusAfter: true
				}
			}
		})
	);
	const committees = $derived(
		groupPapersByCommittee(papers).map((group) => ({
			abbreviation: group.committee.abbreviation,
			papers: group.agendaItems.flatMap((agendaItem) => agendaItem.papers)
		}))
	);

	const statusLabels: Record<TimelineStatus, () => string> = {
		ACCEPTED: () => m.paperStatusAccepted(),
		REVISED: () => m.paperStatusRevised(),
		SUBMITTED: () => m.paperStatusSubmitted(),
		CHANGES_REQUESTED: () => m.paperStatusChangesRequested()
	};
	// The paper hub's status colours (`DetailedPaperStats`).
	const colors: Record<TimelineStatus, string> = {
		ACCEPTED: '#4ade80',
		REVISED: '#38bdf8',
		SUBMITTED: '#facc15',
		CHANGES_REQUESTED: '#f87171'
	};

	const weekLabel = (monday: Date) =>
		m.statsWeekOf({
			date: new Intl.DateTimeFormat(getLocale(), {
				day: '2-digit',
				month: '2-digit',
				timeZone: 'UTC'
			}).format(monday)
		});

	const now = new Date();
	const chart = $derived(
		paperTimelineChart({
			committees,
			now,
			labels: {
				week: weekLabel,
				status: (status) => statusLabels[status](),
				committees: m.committees(),
				weeks: m.statsWeeks(),
				papers: m.papers()
			},
			colors
		})
	);

	// Per week each committee, then the week's total (newest week first).
	const tableRows = $derived(paperTimelineTable({ committees, now }));
</script>

{#if chart.yLabels.length > 0}
	<section class="card border border-base-300 bg-base-200 mt-4">
		<div class="card-body p-4 gap-3">
			<h3 class="card-title text-base font-semibold">
				<i aria-hidden="true" class="ph-duotone ph-cube text-base-content/70"></i>
				{m.statsPaperTimeline()}
			</h3>
			<p class="text-sm text-base-content/70">{m.statsPaperTimelineDescription()}</p>

			<Bar3DChart data={chart} label={m.statsPaperTimeline()} />

			<ChartDataTable>
				<table class="table table-sm">
					<thead>
						<tr>
							<th scope="col">{m.statsWeeks()}</th>
							<th scope="col">{m.committees()}</th>
							{#each TIMELINE_STATUSES as status (status)}
								<th scope="col" class="text-right">{statusLabels[status]()}</th>
							{/each}
						</tr>
					</thead>
					{#each tableRows as row (row.week.getTime())}
						<tbody>
							{#each row.committees as committee (committee.abbreviation)}
								<tr>
									<th scope="row" class="font-normal">{weekLabel(row.week)}</th>
									<th scope="row" class="font-normal">{committee.abbreviation}</th>
									{#each committee.counts as count, index (TIMELINE_STATUSES[index])}
										<td class="text-right tabular-nums">{count}</td>
									{/each}
								</tr>
							{/each}
							<tr class="font-semibold">
								<th scope="row">{weekLabel(row.week)}</th>
								<th scope="row">{m.total()}</th>
								{#each row.total as count, index (TIMELINE_STATUSES[index])}
									<td class="text-right tabular-nums">{count}</td>
								{/each}
							</tr>
						</tbody>
					{/each}
				</table>
			</ChartDataTable>
		</div>
	</section>
{/if}
