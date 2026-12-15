<!--
	@component
	How helpful the authors found the reviews (`reviewFeedbackStatistics`): the overall rating, its
	distribution and tags, each reviewer by pseudonym, and breakdowns by outcome, paper type and
	week. Groups below the minimum show their size only. For project management and content leads;
	the others read why they see nothing.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { client } from '#lib/api/rumbleClient/client';
	import { fetchTeamAccess } from '#lib/api/teamAccess';
	import { canReadReviewFeedback } from '#lib/helpers/teamAccess';
	import { BarChart, LineChart } from '#lib/components/charts/echarts/index';
	import {
		REVIEW_RATINGS,
		distributionShares,
		isCriticalTag,
		responseRatePercent
	} from '#lib/helpers/reviewFeedback';
	import {
		reviewFeedbackTagLabel,
		reviewOutcomeLabel,
		reviewRatingLabel,
		reviewedPaperTypeLabel
	} from '#lib/helpers/reviewFeedbackLabels';

	let { conferenceId }: { conferenceId: string } = $props();

	const allowed = $derived(canReadReviewFeedback(await fetchTeamAccess(conferenceId)));

	const stats = $derived(
		allowed
			? await client.query.reviewFeedbackStatistics({
					__args: { conferenceId },
					minCount: true,
					rateableReviews: true,
					count: true,
					shown: true,
					average: true,
					distribution: true,
					tags: { tag: true, count: true },
					reviewers: {
						code: true,
						count: true,
						shown: true,
						average: true,
						distribution: true,
						topTags: true
					},
					byOutcome: { label: true, count: true, shown: true, average: true },
					byPaperType: { label: true, count: true, shown: true, average: true },
					byWeek: { label: true, count: true, shown: true, average: true }
				})
			: null
	);

	const number = (value: number, digits = 2) =>
		value.toLocaleString(getLocale(), {
			minimumFractionDigits: digits,
			maximumFractionDigits: digits
		});

	const responseRate = $derived(
		stats ? responseRatePercent({ rated: stats.count, rateable: stats.rateableReviews }) : null
	);

	/** The weeks with an average to plot: a trend needs two. */
	const shownWeeks = $derived((stats?.byWeek ?? []).filter((week) => week.average !== null));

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

	const RATING_BAR_COLORS = [
		'bg-error',
		'bg-error/60',
		'bg-warning',
		'bg-success/60',
		'bg-success'
	];
</script>

{#snippet hidden(count: number)}
	<span
		class="text-base-content/60 text-xs"
		title={m.reviewFeedbackHiddenHint({ min: stats?.minCount ?? 3 })}
	>
		{m.reviewFeedbackTooFew({ min: stats?.minCount ?? 3 })}
		<span class="sr-only">({m.reviewFeedbackRatingsCount({ count })})</span>
	</span>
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
											title={m.reviewFeedbackBreakdownHiddenHint({ min: stats?.minCount ?? 3 })}
											>–</span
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

{#if !allowed}
	<div class="alert" data-testid="review-feedback-stats-restricted">
		<i aria-hidden="true" class="ph-duotone ph-lock-simple"></i>
		<span>{m.reviewFeedbackStatsRestricted()}</span>
	</div>
{:else if stats}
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
					<div class="stat px-4 py-3">
						<div class="stat-title text-xs">{m.reviewFeedbackRatings()}</div>
						<div class="stat-value text-2xl tabular-nums">{stats.count}</div>
						<div class="stat-desc">
							{m.reviewFeedbackOfRateable({ count: stats.rateableReviews })}
						</div>
					</div>
					<div class="stat px-4 py-3">
						<div class="stat-title text-xs">{m.reviewFeedbackResponseRate()}</div>
						<div class="stat-value text-2xl tabular-nums">
							{responseRate === null ? '–' : `${responseRate} %`}
						</div>
						<div class="stat-desc">{m.reviewFeedbackResponseRateHint()}</div>
					</div>
					<div class="stat px-4 py-3">
						<div class="stat-title text-xs">{m.reviewFeedbackReviewersRated()}</div>
						<div class="stat-value text-2xl tabular-nums">{stats.reviewers.length}</div>
						<div class="stat-desc">{m.reviewFeedbackReviewersRatedHint()}</div>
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
						</div>
						<div>
							<h4 class="text-base-content/70 mb-2 text-xs font-semibold tracking-wider uppercase">
								{m.reviewFeedbackTags()}
							</h4>
							{#if stats.tags.length === 0}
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
													class="block h-full {isCriticalTag(entry.tag)
														? 'bg-warning'
														: 'bg-success'}"
													style:width="{(entry.count / max) * 100}%"
												></span>
											</span>
											<span class="w-8 text-right tabular-nums">{entry.count}</span>
										</li>
									{/each}
								</ul>
							{/if}
						</div>
					</div>
				{/if}
			</div>
		</section>

		{#if stats.reviewers.length > 0}
			<section
				class="card border-base-300 bg-base-200 border"
				aria-labelledby="review-feedback-reviewers"
			>
				<div class="card-body gap-2 p-4">
					<h3 id="review-feedback-reviewers" class="card-title text-base font-semibold">
						<i aria-hidden="true" class="ph-duotone ph-user-circle-dashed text-base-content/70"></i>
						{m.reviewFeedbackByReviewer()}
					</h3>
					<p class="text-base-content/70 text-sm">{m.reviewFeedbackByReviewerHint()}</p>
					<div class="overflow-x-auto">
						<table class="table table-sm" data-testid="review-feedback-reviewers">
							<thead>
								<tr>
									<th scope="col">{m.reviewFeedbackPseudonym()}</th>
									<th scope="col" class="text-right">{m.reviewFeedbackRatings()}</th>
									<th scope="col" class="text-right">{m.reviewFeedbackAverage()}</th>
									<th scope="col" class="min-w-40">{m.reviewFeedbackDistribution()}</th>
									<th scope="col">{m.reviewFeedbackTopTags()}</th>
								</tr>
							</thead>
							<tbody>
								{#each stats.reviewers as reviewer (reviewer.code)}
									<tr>
										<td class="font-mono text-sm whitespace-nowrap">{reviewer.code}</td>
										<td class="text-right tabular-nums">{reviewer.count}</td>
										<td class="text-right tabular-nums">
											{#if reviewer.average !== null}
												<span class="inline-flex items-center gap-1.5 font-semibold">
													<span
														aria-hidden="true"
														class="size-2 rounded-full {averageTone(reviewer.average)}"
													></span>
													{number(reviewer.average)}
												</span>
											{:else}
												{@render hidden(reviewer.count)}
											{/if}
										</td>
										<td>
											{#if reviewer.distribution}
												<div
													class="rounded-field flex h-3 w-full overflow-hidden"
													role="img"
													aria-label={reviewer.distribution
														.map((count, index) => `${index + 1}: ${count}`)
														.join(', ')}
												>
													{#each distributionShares(reviewer.distribution) as share, index (index)}
														<span class={RATING_BAR_COLORS[index]} style:width="{share}%"></span>
													{/each}
												</div>
											{/if}
										</td>
										<td>
											<div class="flex flex-wrap gap-1">
												{#each reviewer.topTags as tag (tag)}
													<span class="badge badge-sm badge-ghost gap-1">
														<i
															aria-hidden="true"
															class="ph-duotone {isCriticalTag(tag)
																? 'ph-warning'
																: 'ph-check-circle'}"
														></i>
														{reviewFeedbackTagLabel(tag)}
													</span>
												{/each}
											</div>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
					<p
						class="text-base-content/60 flex flex-wrap items-center gap-3 text-xs"
						aria-hidden="true"
					>
						{#each REVIEW_RATINGS as rating, index (rating)}
							<span class="flex items-center gap-1">
								<span class="inline-block size-2.5 rounded-sm {RATING_BAR_COLORS[index]}"></span>
								{rating}
							</span>
						{/each}
					</p>
				</div>
			</section>
		{/if}

		{#if stats.count > 0}
			<div class="grid gap-4 md:grid-cols-2">
				{@render groupTable(m.reviewFeedbackByOutcome(), stats.byOutcome, reviewOutcomeLabel)}
				{@render groupTable(
					m.reviewFeedbackByPaperType(),
					stats.byPaperType,
					reviewedPaperTypeLabel
				)}
			</div>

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
		{/if}
	</div>
{/if}
