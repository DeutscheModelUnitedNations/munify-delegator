<!--
	@component
	Below a review its author reads: how helpful was it, one click on a 1–5 scale, then optionally
	why (tags), once. Both are final and stored anonymously (`docs/architecture/review-feedback.md`):
	nobody, the author included, reads the rating back, so after a reload it only says that it was
	rated.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { client, type HelpfulnessFeedbackState } from '#lib/api/rumbleClient/client';
	import { errorToastMessage } from '#lib/utils/toast';
	import {
		REVIEW_FEEDBACK_TAGS,
		REVIEW_RATINGS,
		isCriticalTag,
		type ReviewFeedbackTag
	} from '#lib/helpers/reviewFeedback';
	import { reviewFeedbackTagLabel, reviewRatingLabel } from '#lib/helpers/reviewFeedbackLabels';

	let { reviewId, surveyState }: { reviewId: string; surveyState: HelpfulnessFeedbackState } =
		$props();

	/** This visit's steps; the live `surveyState` turns RATED as soon as the rating is stored. */
	type TagStep = { kind: 'tags'; rating: number; feedbackId: string };
	type Step = { kind: 'ask' } | TagStep | { kind: 'done'; rating: number };
	let step = $state<Step>({ kind: 'ask' });
	let sending = $state(false);
	let picked = $state<ReviewFeedbackTag[]>([]);

	async function rate(rating: number) {
		if (sending) return;
		sending = true;
		try {
			const feedbackId = await client.mutate.rateReview({ __args: { reviewId, rating } });
			// a scalar answer comes typed as a subscribable; its value is the id
			step = { kind: 'tags', rating, feedbackId: String(feedbackId) };
		} catch (error) {
			toast.error(errorToastMessage(error));
		} finally {
			sending = false;
		}
	}

	function toggle(tag: ReviewFeedbackTag) {
		picked = picked.includes(tag) ? picked.filter((entry) => entry !== tag) : [...picked, tag];
	}

	/** Sends the picked tags; its button is disabled while none is picked or a request runs. */
	async function sendTags({ rating, feedbackId }: TagStep) {
		sending = true;
		try {
			await client.mutate.addReviewFeedbackTags({
				__args: { reviewId, feedbackId, tags: picked }
			});
			step = { kind: 'done', rating };
		} catch (error) {
			toast.error(errorToastMessage(error));
		} finally {
			sending = false;
		}
	}

	function skipTags() {
		if (step.kind === 'tags') step = { kind: 'done', rating: step.rating };
	}

	const questionId = $derived(`review-helpfulness-${reviewId}`);
</script>

{#snippet ratingButtons()}
	<div class="grid grid-cols-5 gap-1">
		{#each REVIEW_RATINGS as rating (rating)}
			<button
				type="button"
				class="btn btn-sm sm:btn-md h-auto min-h-0 flex-col gap-0.5 px-1 py-1.5 font-normal"
				disabled={sending}
				aria-label={m.reviewFeedbackRatingAria({ rating, label: reviewRatingLabel(rating) })}
				onclick={() => rate(rating)}
			>
				<span class="text-base font-semibold tabular-nums">{rating}</span>
				<span class="text-[0.65rem] leading-tight sm:text-xs">{reviewRatingLabel(rating)}</span>
			</button>
		{/each}
	</div>
{/snippet}

{#snippet tagChoice(tagStep: TagStep)}
	<div
		class="rounded-field border-base-300 bg-base-100 mt-2 flex flex-col gap-2 border p-3"
		data-testid="review-helpfulness-tags"
	>
		<p class="text-sm">
			<i aria-hidden="true" class="ph-duotone ph-check-circle text-success"></i>
			{m.reviewFeedbackThanksRated({ label: reviewRatingLabel(tagStep.rating) })}
			<span class="text-base-content/70">{m.reviewFeedbackTagsQuestion()}</span>
		</p>
		<div class="flex flex-wrap gap-1.5">
			{#each REVIEW_FEEDBACK_TAGS as tag (tag)}
				{@const active = picked.includes(tag)}
				<button
					type="button"
					class="btn btn-xs rounded-full {active
						? isCriticalTag(tag)
							? 'btn-warning'
							: 'btn-success'
						: 'btn-outline border-base-300'}"
					aria-pressed={active}
					disabled={sending}
					onclick={() => toggle(tag)}
				>
					{#if active}<i aria-hidden="true" class="ph-fill ph-check"></i>{/if}
					{reviewFeedbackTagLabel(tag)}
				</button>
			{/each}
		</div>
		<div class="flex justify-end gap-2">
			<button type="button" class="btn btn-ghost btn-sm" onclick={skipTags} disabled={sending}>
				{m.reviewFeedbackTagsSkip()}
			</button>
			<button
				type="button"
				class="btn btn-primary btn-sm"
				onclick={() => sendTags(tagStep)}
				disabled={picked.length === 0 || sending}
			>
				{m.reviewFeedbackTagsSend()}
			</button>
		</div>
	</div>
{/snippet}

{#if step.kind === 'ask' && surveyState === 'OPEN'}
	<div
		class="rounded-field border-base-300 bg-base-100 mt-2 flex flex-col gap-2 border border-dashed p-3"
		role="group"
		aria-labelledby={questionId}
		data-testid="review-helpfulness-survey"
	>
		<div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
			<p id={questionId} class="text-sm font-semibold">{m.reviewFeedbackQuestion()}</p>
			<p class="text-base-content/60 flex items-center gap-1 text-xs">
				<i aria-hidden="true" class="ph-duotone ph-mask-happy"></i>
				{m.reviewFeedbackAnonymousHint()}
			</p>
		</div>
		{@render ratingButtons()}
	</div>
{:else if step.kind === 'tags'}
	{@render tagChoice(step)}
{:else if step.kind === 'done' || surveyState === 'RATED'}
	<p
		class="text-base-content/60 mt-2 flex items-center gap-1 text-xs"
		data-testid="review-helpfulness-rated"
	>
		<i aria-hidden="true" class="ph-duotone ph-check-circle"></i>
		{step.kind === 'done'
			? m.reviewFeedbackThanksRated({ label: reviewRatingLabel(step.rating) })
			: m.reviewFeedbackRated()}
	</p>
{/if}
