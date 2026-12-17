<!--
	@component
	How helpful the authors found the reviews (`reviewFeedbackStatistics`): mean, median, spread and
	middle half of the ratings, their distribution and tags, how far reviewers differ (nobody named,
	`ReviewerSpreadCard`), and breakdowns by outcome, paper type and week. Groups below the minimum
	show their size only. For the whole team, like the rest of the statistics.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import ReviewerSpreadCard from './ReviewerSpreadCard.svelte';
	import { BarChart, LineChart } from '#lib/components/charts/echarts/index';
	import { REVIEW_RATINGS, isCriticalTag, responseRatePercent } from '#lib/helpers/reviewFeedback';
	import {
		reviewFeedbackTagLabel,
		reviewOutcomeLabel,
		reviewRatingLabel,
		reviewedPaperTypeLabel
	} from '#lib/helpers/reviewFeedbackLabels';

	let { conferenceId }: { conferenceId: string } = $props();

	const stats = $derived(
		await client.query.reviewFeedbackStatistics({
			__args: { conferenceId },
			minCount: true,
			rateableReviews: true,
			ratedReviews: true,
			count: true,
			shown: true,
			average: true,
			median: true,
			standardDeviation: true,
			lowerQuartile: true,
			upperQuartile: true,
			distribution: true,
			tags: { tag: true, count: true },
			reviewerSpread: {
				minRatings: true,
				minReviewers: true,
				reviewers: true,
				shown: true,
				averageSpread: true,
				lowestAverage: true,
				highestAverage: true,
				averageHistogram: true,
				reviewerEffect: true
			},
			byOutcome: { label: true, count: true, shown: true, average: true },
			byPaperType: { label: true, count: true, shown: true, average: true },
			byWeek: { label: true, count: true, shown: true, average: true }
		})
	);

	const number = (value: number, digits = 2) =>
		value.toLocaleString(getLocale(), {
			minimumFractionDigits: digits,
			maximumFractionDigits: digits
		});

	const responseRate = $derived(
		responseRatePercent({ rated: stats.ratedReviews, rateable: stats.rateableReviews })
	);

	/** The weeks with an average to plot: a trend needs two. The table below lists every week. */
	const shownWeeks = $derived(stats.byWeek.filter((week) => week.average !== null));

	/**
	 * A week's Monday (`2026-12-14`) as the reader writes dates. The client turns date-like strings
	 * into dates on the way, so the label is read through `String` either way.
	 */
	function weekLabel(label: string) {
		const date = new Date(String(label));
		if (Number.isNaN(date.getTime())) return String(label);
		return date.toLocaleDateString(getLocale(), {
			day: '2-digit',
			month: '2-digit',
			timeZone: 'UTC'
		});
	}

	/** Colour of the dot beside an average on the 1–5 scale; the number keeps the text colour. */
	const averageTone = (average: number) =>
		average >= 4 ? 'bg-success' : average >= 3 ? 'bg-warning' : 'bg-error';
</script>

{#snippet hidden(count: number)}
	<span
		class="text-base-content/60 text-xs"
		title={m.reviewFeedbackHiddenHint({ min: stats.minCount })}
	>
		{m.reviewFeedbackTooFew({ min: stats.minCount })}
		<span class="sr-only">({m.reviewFeedbackRatingsCount({ count })})</span>
	</span>
{/snippet}

{#snippet figure(title: string, value: number | null, hint: string)}
	<div class="stat px-4 py-3">
		<div class="stat-title text-xs">{title}</div>
		<div class="stat-value text-2xl tabular-nums">{value === null ? '–' : number(value)}</div>
		<div class="stat-desc whitespace-normal">{hint}</div>
	</div>
{/snippet}

{#snippet groupTable(
	title: string,
	rows: { label: string; count: number; shown: boolean; average: number | null }[],
	labelOf: (label: string) => string
)}
	<div class="card border-base-300 bg-base-200 border">
		<div class="card-body gap-2 p-4">
			<h3 class="text-sm font-semibold">{title}</h3>
			{#if rows.length === 0}
				<p class="text-base-content/60 text-sm">{m.noDataAvailable()}</p>
			{:else}
				<table class="table table-sm">
					<thead>
						<tr>
							<th scope="col">{m.reviewFeedbackGroup()}</th>
							<th scope="col" class="text-right">{m.reviewFeedbackRatings()}</th>
							<th scope="col" class="text-right">{m.reviewFeedbackAverage()}</th>
						</tr>
					</thead>
					<tbody>
						{#each rows as row (row.label)}
							<tr>
								<td>{labelOf(row.label)}</td>
								<td class="text-right tabular-nums">{row.count}</td>
								<td class="text-right tabular-nums">
									{#if row.average !== null}
										<span class="inline-flex items-center gap-1.5 font-semibold"
											><span
												aria-hidden="true"
												class="size-2 rounded-full {averageTone(row.average)}"
											></span>{number(row.average)}</span
										>
									{:else}
										<span
											class="text-base-content/50"
											title={m.reviewFeedbackBreakdownHiddenHint({ min: stats.minCount })}>–</span
										>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}
		</div>
	</div>
{/snippet}

{#snippet averageFigure()}
	<div class="stat px-4 py-3">
		<div class="stat-title text-xs">{m.reviewFeedbackAverage()}</div>
		<div class="stat-value text-2xl">
			{#if stats.average !== null}
				<span
					aria-hidden="true"
					class="inline-block size-3 rounded-full align-middle {averageTone(stats.average)}"
				></span>
				{number(stats.average)}
				<span class="text-base-content/50 text-base font-normal">/ 5</span>
			{:else}
				–
			{/if}
		</div>
		<div class="stat-desc">
			{stats.average !== null
				? reviewRatingLabel(Math.round(stats.average))
				: m.reviewFeedbackTooFew({ min: stats.minCount })}
		</div>
	</div>
{/snippet}

{#snippet quartilesFigure()}
	<div class="stat px-4 py-3">
		<div class="stat-title text-xs">{m.reviewFeedbackQuartiles()}</div>
		<div class="stat-value text-2xl tabular-nums">
			{#if stats.lowerQuartile !== null && stats.upperQuartile !== null}
				{number(stats.lowerQuartile, 1)}–{number(stats.upperQuartile, 1)}
			{:else}
				–
			{/if}
		</div>
		<div class="stat-desc whitespace-normal">{m.reviewFeedbackQuartilesHint()}</div>
	</div>
{/snippet}

{#snippet distributionChart()}
	{#if stats.distribution}
		<BarChart
			labels={REVIEW_RATINGS.map(String)}
			xAxisName={m.reviewFeedbackScaleAxis()}
			values={stats.distribution}
			height="220px"
		/>
	{:else}
		{@render hidden(stats.count)}
	{/if}
{/snippet}

{#snippet tagList()}
	{#if !stats.shown}
		<p class="text-base-content/60 text-sm">
			{m.reviewFeedbackTagsWithheld({ min: stats.minCount })}
		</p>
	{:else if stats.tags.length === 0}
		<p class="text-base-content/60 text-sm">{m.reviewFeedbackNoTagsYet()}</p>
	{:else}
		<ul class="flex flex-col gap-1.5">
			{#each stats.tags as entry (entry.tag)}
				{@const max = stats.tags[0]?.count ?? 1}
				<li class="flex items-center gap-2 text-sm">
					<span class="w-40 shrink-0 truncate">
						<i
							aria-hidden="true"
							class="ph-duotone {isCriticalTag(entry.tag)
								? 'ph-warning text-warning'
								: 'ph-check-circle text-success'}"
						></i>
						{reviewFeedbackTagLabel(entry.tag)}
					</span>
					<span class="bg-base-300 rounded-field h-2 flex-1 overflow-hidden">
						<span
							class="block h-full {isCriticalTag(entry.tag) ? 'bg-warning' : 'bg-success'}"
							style:width="{(entry.count / max) * 100}%"
						></span>
					</span>
					<span class="w-8 text-right tabular-nums">{entry.count}</span>
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

{#snippet weeks()}
	{#if shownWeeks.length >= 2}
		<section
			class="card border-base-300 bg-base-200 border"
			aria-labelledby="review-feedback-weeks"
		>
			<div class="card-body gap-2 p-4">
				<h3 id="review-feedback-weeks" class="text-sm font-semibold">
					{m.reviewFeedbackByWeek()}
				</h3>
				<LineChart
					xAxisData={shownWeeks.map((week) => weekLabel(week.label))}
					series={[
						{
							name: m.reviewFeedbackAverage(),
							data: shownWeeks.map((week) => week.average ?? 0)
						}
					]}
					showLegend={false}
					height="220px"
				/>
			</div>
		</section>
	{/if}
	{@render groupTable(m.reviewFeedbackByWeekTable(), stats.byWeek, weekLabel)}
{/snippet}

<div class="flex flex-col gap-4" data-testid="review-feedback-stats">
	<p class="text-base-content/70 flex items-start gap-2 text-sm">
		<i aria-hidden="true" class="ph-duotone ph-shield-check mt-0.5"></i>
		<span>{m.reviewFeedbackStatsPrivacy({ min: stats.minCount })}</span>
	</p>

	<section
		class="card border-base-300 bg-base-200 border"
		aria-labelledby="review-feedback-overview"
	>
		<div class="card-body gap-3 p-4">
			<h3 id="review-feedback-overview" class="card-title text-base font-semibold">
				<i aria-hidden="true" class="ph-duotone ph-thumbs-up text-base-content/70"></i>
				{m.reviewFeedbackOverview()}
			</h3>
			<div class="stats stats-vertical sm:stats-horizontal w-full max-sm:grid-cols-2">
				{@render averageFigure()}
				{@render figure(m.reviewFeedbackMedian(), stats.median, m.reviewFeedbackMedianHint())}
				{@render figure(
					m.reviewFeedbackStandardDeviation(),
					stats.standardDeviation,
					m.reviewFeedbackStandardDeviationHint()
				)}
				{@render quartilesFigure()}
			</div>
			<div class="stats stats-vertical sm:stats-horizontal w-full max-sm:grid-cols-2">
				<div class="stat px-4 py-3">
					<div class="stat-title text-xs">{m.reviewFeedbackRatings()}</div>
					<div class="stat-value text-2xl tabular-nums">{stats.count}</div>
					<div class="stat-desc">
						{m.reviewFeedbackOfRateable({
							rated: stats.ratedReviews,
							count: stats.rateableReviews
						})}
					</div>
				</div>
				<div class="stat px-4 py-3">
					<div class="stat-title text-xs">{m.reviewFeedbackResponseRate()}</div>
					<div class="stat-value text-2xl tabular-nums">
						{responseRate === null ? '–' : `${responseRate} %`}
					</div>
					<div class="stat-desc">{m.reviewFeedbackResponseRateHint()}</div>
				</div>
			</div>

			{#if stats.count === 0}
				<p class="text-base-content/60 text-sm">{m.reviewFeedbackNone()}</p>
			{:else}
				<div class="grid gap-4 lg:grid-cols-2">
					<div>
						<h4 class="text-base-content/70 mb-1 text-xs font-semibold tracking-wider uppercase">
							{m.reviewFeedbackDistribution()}
						</h4>
						{@render distributionChart()}
					</div>
					<div>
						<h4 class="text-base-content/70 mb-2 text-xs font-semibold tracking-wider uppercase">
							{m.reviewFeedbackTags()}
						</h4>
						{@render tagList()}
					</div>
				</div>
			{/if}
		</div>
	</section>

	<ReviewerSpreadCard spread={stats.reviewerSpread} />

	{#if stats.count > 0}
		<div class="grid gap-4 md:grid-cols-2">
			{@render groupTable(m.reviewFeedbackByOutcome(), stats.byOutcome, reviewOutcomeLabel)}
			{@render groupTable(m.reviewFeedbackByPaperType(), stats.byPaperType, reviewedPaperTypeLabel)}
		</div>

		{@render weeks()}
	{/if}
</div>
