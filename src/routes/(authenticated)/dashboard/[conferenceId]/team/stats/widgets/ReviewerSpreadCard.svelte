<!--
	@component
	How far the reviewers' feedback differs in helpfulness (`reviewFeedbackStatistics.reviewerSpread`),
	naming nobody: the spread and range of the reviewers' averages, how many reviewers count, the
	reviewer effect (ICC) in words and a histogram of the averages. Until enough reviewers have
	enough ratings it says how many are missing.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import { BarChart } from '#lib/components/charts/echarts/index';
	import { REVIEWER_AVERAGE_BINS } from '#lib/helpers/reviewFeedback';
	import { reviewerEffectLabel } from '#lib/helpers/reviewFeedbackLabels';

	interface Spread {
		minRatings: number;
		minReviewers: number;
		reviewers: number;
		shown: boolean;
		averageSpread: number | null;
		lowestAverage: number | null;
		highestAverage: number | null;
		averageHistogram: number[] | null;
		reviewerEffect: number | null;
	}

	let { spread }: { spread: Spread } = $props();

	const number = (value: number) =>
		value.toLocaleString(getLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	const short = (value: number) => value.toLocaleString(getLocale(), { maximumFractionDigits: 1 });
	const binLabels = REVIEWER_AVERAGE_BINS.map((bin) => `${short(bin.from)}–${short(bin.to)}`);
</script>

<section
	class="card border-base-300 bg-base-200 border"
	aria-labelledby="review-feedback-spread"
	data-testid="review-feedback-spread"
>
	<div class="card-body gap-3 p-4">
		<h3 id="review-feedback-spread" class="card-title text-base font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-users-three text-base-content/70"></i>
			{m.reviewFeedbackSpreadTitle()}
		</h3>
		<p class="text-base-content/70 text-sm">
			{m.reviewFeedbackSpreadHint({ minRatings: spread.minRatings })}
		</p>
		{#if !spread.shown}
			<p class="text-base-content/60 text-sm" data-testid="review-feedback-spread-pending">
				{m.reviewFeedbackSpreadPending({
					minReviewers: spread.minReviewers,
					minRatings: spread.minRatings,
					reviewers: spread.reviewers
				})}
			</p>
		{:else}
			<div class="stats stats-vertical sm:stats-horizontal w-full max-sm:grid-cols-2">
				<div class="stat px-4 py-3">
					<div class="stat-title text-xs">{m.reviewFeedbackReviewersCounted()}</div>
					<div class="stat-value text-2xl tabular-nums">{spread.reviewers}</div>
					<div class="stat-desc">
						{m.reviewFeedbackReviewersCountedHint({ min: spread.minRatings })}
					</div>
				</div>
				<div class="stat px-4 py-3">
					<div class="stat-title text-xs">{m.reviewFeedbackAverageSpread()}</div>
					<div class="stat-value text-2xl tabular-nums">
						{spread.averageSpread === null ? '–' : number(spread.averageSpread)}
					</div>
					<div class="stat-desc whitespace-normal">{m.reviewFeedbackAverageSpreadHint()}</div>
				</div>
				<div class="stat px-4 py-3">
					<div class="stat-title text-xs">{m.reviewFeedbackAverageRange()}</div>
					<div class="stat-value text-2xl tabular-nums">
						{#if spread.lowestAverage !== null && spread.highestAverage !== null}
							{number(spread.lowestAverage)}–{number(spread.highestAverage)}
						{:else}
							–
						{/if}
					</div>
					<div class="stat-desc">{m.reviewFeedbackAverageRangeHint()}</div>
				</div>
				<div class="stat px-4 py-3">
					<div class="stat-title text-xs">{m.reviewFeedbackReviewerEffect()}</div>
					<div class="stat-value text-2xl tabular-nums">
						{spread.reviewerEffect === null ? '–' : `${Math.round(spread.reviewerEffect * 100)} %`}
					</div>
					<div class="stat-desc whitespace-normal">
						{spread.reviewerEffect === null ? '' : reviewerEffectLabel(spread.reviewerEffect)}
					</div>
				</div>
			</div>
			<p class="text-base-content/60 text-xs">{m.reviewFeedbackReviewerEffectHint()}</p>
			{#if spread.averageHistogram}
				<div>
					<h4 class="text-base-content/70 mb-1 text-xs font-semibold tracking-wider uppercase">
						{m.reviewFeedbackAverageHistogram()}
					</h4>
					<BarChart
						labels={binLabels}
						values={spread.averageHistogram}
						xAxisName={m.reviewFeedbackAverageHistogramAxis()}
						yAxisName={m.reviewFeedbackAverageHistogramValue()}
						height="200px"
					/>
				</div>
			{/if}
		{/if}
	</div>
</section>
