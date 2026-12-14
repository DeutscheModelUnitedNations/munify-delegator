<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import {
		NO_REVIEW_REASONS,
		noReviewReasonLabel,
		noReviewStandardText,
		type NoReviewReason
	} from '#lib/helpers/noReviewReasons';
	import type { EditorNoReview } from './reviewDraft';
	import type { DuplicateCandidate } from './noReviewCandidates';
	import NoReviewDuplicatePicker from './NoReviewDuplicatePicker.svelte';

	/**
	 * Why the review sends the paper back without feedback: the reason (`OTHER` last and
	 * discouraged), for a duplicate the paper that counts instead, and what the participants will
	 * read for it above the comment.
	 */
	interface Props {
		noReview: EditorNoReview;
		candidates: DuplicateCandidate[];
		conferenceId: string;
	}

	let { noReview = $bindable(), candidates, conferenceId }: Props = $props();

	const isReason = (value: string): value is NoReviewReason =>
		NO_REVIEW_REASONS.some((reason) => reason === value);

	function pickReason(value: string) {
		noReview = { ...noReview, reason: isReason(value) ? value : null };
	}

	const standardText = $derived(
		noReview.reason ? noReviewStandardText(noReview.reason) : undefined
	);
</script>

<div class="bg-base-100 rounded-box flex flex-col gap-3 p-3" data-testid="no-review-panel">
	<p class="text-base-content/70 text-sm">{m.noReviewPanelHint()}</p>

	<label class="flex flex-col gap-1">
		<span class="label">{m.noReviewReasonLabel()}</span>
		<select
			class="select w-full"
			data-testid="no-review-reason"
			value={noReview.reason ?? ''}
			onchange={(event) => pickReason(event.currentTarget.value)}
		>
			<option value="" disabled>{m.noReviewReasonPlaceholder()}</option>
			{#each NO_REVIEW_REASONS as reason (reason)}
				<option value={reason}>
					{reason === 'OTHER' ? '⚠ ' : ''}{noReviewReasonLabel(reason)}
				</option>
			{/each}
		</select>
	</label>

	{#if noReview.reason === 'OTHER'}
		<div class="alert alert-warning alert-soft" role="status">
			<i aria-hidden="true" class="ph-duotone ph-warning"></i>
			<span>{m.noReviewOtherWarning()}</span>
		</div>
	{/if}

	{#if noReview.reason === 'DUPLICATE'}
		<NoReviewDuplicatePicker
			duplicateOfPaperId={noReview.duplicateOfPaperId}
			{candidates}
			{conferenceId}
			onPick={(paperId) => (noReview = { ...noReview, duplicateOfPaperId: paperId })}
		/>
	{/if}

	{#if noReview.reason}
		<div class="flex flex-col gap-1 text-sm">
			{#if standardText}
				<span class="font-semibold">{m.noReviewParticipantsRead()}</span>
				<blockquote class="border-base-300 border-l-4 pl-3 italic">{standardText}</blockquote>
			{:else}
				<span class="text-base-content/70">{m.noReviewOtherParticipantsRead()}</span>
			{/if}
		</div>
	{/if}
</div>
