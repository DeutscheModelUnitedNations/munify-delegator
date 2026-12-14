<script lang="ts">
	import type { PaperstatusEnum } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { getPaperStatusIcon } from '#lib/utils/enumIcons';
	import NoReviewPanel from './NoReviewPanel.svelte';
	import type { EditorNoReview } from './reviewDraft';
	import type { DuplicateCandidate } from './noReviewCandidates';

	/**
	 * The verdict a review gives: the two usual ones as big buttons, and beside them a small square
	 * one sending the paper back without a review (`NOT_REVIEWED`), which expands into its panel
	 * (reason, the paper that counts instead) while the two shrink. Picking one of them goes back.
	 */
	interface Props {
		transitions: { value: PaperstatusEnum; label: string }[];
		selected: PaperstatusEnum;
		noReview: EditorNoReview;
		/** The delegation's other papers, one of which a duplicate names. */
		duplicateCandidates: DuplicateCandidate[];
		conferenceId: string;
	}

	let {
		transitions,
		selected = $bindable(),
		noReview = $bindable(),
		duplicateCandidates,
		conferenceId
	}: Props = $props();

	const noReviewOpen = $derived(selected === 'NOT_REVIEWED');

	function buttonClass(value: PaperstatusEnum) {
		const size = noReviewOpen ? 'btn-sm' : '';
		if (selected !== value) return `btn-outline ${size}`;
		return `${value === 'CHANGES_REQUESTED' ? 'btn-warning' : 'btn-success'} ${size}`;
	}
</script>

<div class="flex flex-col gap-2" data-tour="paperhub.review.status">
	<span class="text-sm font-semibold" id="review-verdict-label">{m.newStatus()}</span>
	<div
		class="flex w-full items-center gap-2 max-sm:flex-wrap"
		role="radiogroup"
		aria-labelledby="review-verdict-label"
	>
		{#each transitions as transition (transition.value)}
			<label class="cursor-pointer {noReviewOpen ? 'flex-none' : 'flex-1'}">
				<input
					type="radio"
					name="status_tabs"
					class="peer sr-only"
					checked={selected === transition.value}
					onchange={() => (selected = transition.value)}
				/>
				<div
					class="btn w-full peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 {buttonClass(
						transition.value
					)}"
				>
					<i aria-hidden="true" class="ph-duotone {getPaperStatusIcon(transition.value)}"></i>
					{transition.label}
				</div>
			</label>
		{/each}
		<label
			class="cursor-pointer {noReviewOpen ? 'flex-1' : 'tooltip tooltip-left flex-none'}"
			data-tip={noReviewOpen ? undefined : m.noReviewButton()}
			data-tour="paperhub.review.noReview"
		>
			<input
				type="radio"
				name="status_tabs"
				class="peer sr-only"
				aria-label={m.noReviewButton()}
				checked={noReviewOpen}
				onchange={() => (selected = 'NOT_REVIEWED')}
			/>
			<div
				class="btn peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 {noReviewOpen
					? 'btn-neutral w-full'
					: 'btn-outline btn-square'}"
			>
				<i aria-hidden="true" class="ph-duotone {getPaperStatusIcon('NOT_REVIEWED')}"></i>
				{#if noReviewOpen}{m.noReviewPanelTitle()}{/if}
			</div>
		</label>
	</div>

	{#if noReviewOpen}
		<NoReviewPanel bind:noReview candidates={duplicateCandidates} {conferenceId} />
	{/if}
</div>
