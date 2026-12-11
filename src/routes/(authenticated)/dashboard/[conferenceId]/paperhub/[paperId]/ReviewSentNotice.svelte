<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';

	/**
	 * Above the review form once a review was sent from this page: that it was saved, and the way
	 * on to the next paper of the agenda item, or that none is left. `focus()` puts keyboard focus
	 * on the way on, or on the message without one (`PaperReviewSection` after its scroll).
	 * After the reviewer's first review (`showReviewedPapersHint`, once per person), it also says
	 * that changes on the paper will reach them, and where to change that.
	 */
	interface Props {
		showReviewedPapersHint: boolean;
		hasAgendaItem: boolean;
		hasNextPaper: boolean;
		onNext: () => void;
	}

	let { showReviewedPapersHint, hasAgendaItem, hasNextPaper, onNext }: Props = $props();

	let notice = $state<HTMLElement | null>(null);
	let nextButton = $state<HTMLButtonElement | null>(null);

	export function focus() {
		(nextButton ?? notice)?.focus({ preventScroll: true });
	}
</script>

<div class="alert alert-success" tabindex="-1" bind:this={notice} data-testid="review-sent-notice">
	<i aria-hidden="true" class="ph-duotone ph-check-circle"></i>
	<span>{m.reviewAddedSuccessfully()}</span>
</div>
{#if showReviewedPapersHint}
	<div class="alert alert-info" data-testid="reviewed-papers-hint">
		<i aria-hidden="true" class="ph-duotone ph-bell-ringing"></i>
		<span>
			{m.reviewedPapersHint()}
			<a class="link" href={resolve('my-account/notifications')}>{m.reviewedPapersHintLink()}</a>
		</span>
	</div>
{/if}
{#if hasAgendaItem && hasNextPaper}
	<button
		class="btn btn-outline"
		bind:this={nextButton}
		onclick={onNext}
		data-tour="paperhub.review.next"
	>
		<i aria-hidden="true" class="ph-duotone ph-caret-double-right"></i>
		<span class="runway-text-swoop">{m.jumpToNextPaper()}</span>
	</button>
{:else if hasAgendaItem}
	<div class="flex flex-col items-center justify-center w-full">
		<span class="text-celebrate font-bold text-lg text-center">
			{m.allPapersReviewed()}
		</span>
	</div>
{/if}

<style lang="postcss">
	.runway-text-swoop {
		/* 1. Define the gradient: Base Color -> Shine Color -> Base Color */
		/* We use a wide gradient (200%) so we can slide it across */
		background: linear-gradient(
			110deg,
			#374151 45%,
			/* Left: Standard Text Color (Dark Grey) */ #ffffff 50%,
			/* Center: The "Swoop" highlight (White) */ #374151 55%
				/* Right: Standard Text Color (Dark Grey) */
		);

		/* 2. Key: Clip the background to the text shape */
		background-clip: text;
		-webkit-background-clip: text;

		/* 3. Make the text transparent so the background shows through */
		color: transparent;
		-webkit-text-fill-color: transparent;

		/* 4. Sizing: Make background double width to allow movement */
		background-size: 225% 100%;

		/* 5. Animation */
		animation: shine-pass 2.5s infinite;
	}

	/* Dark theme, chosen or the system's */
	:global([data-theme='dark']) {
		.runway-text-swoop {
			background: linear-gradient(
				110deg,
				#9ca3af 45%,
				/* Base: Light Grey */ #ffffff 50%,
				/* Shine: Bright White */ #9ca3af 55% /* Base: Light Grey */
			);
			background-clip: text;
			-webkit-background-clip: text;
			background-size: 225% 100%;
		}
	}

	/* The Movement Logic */
	@keyframes shine-pass {
		0% {
			background-position: 100% 50%; /* Start: Highlight off to the right */
		}
		100% {
			background-position: 0% 50%; /* End: Highlight moves to the left */
		}
	}

	/* Text Shine (Refined for Success) */
	.text-celebrate {
		background: linear-gradient(90deg, #166534, #22c55e, #166534);
		background-size: 200% auto;
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		animation: text-shimmer 2s linear infinite;
	}

	@keyframes text-shimmer {
		to {
			background-position: 200% center;
		}
	}
</style>
