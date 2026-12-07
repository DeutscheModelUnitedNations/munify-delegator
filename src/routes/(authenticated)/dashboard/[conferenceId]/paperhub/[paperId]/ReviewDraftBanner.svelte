<script lang="ts">
	import { fly } from 'svelte/transition';
	import { prefersReducedMotion } from 'svelte/motion';
	import { m } from '#lib/paraglide/messages';

	/**
	 * Fixed to the bottom of the screen while the reviewer reads a paper that has a stored review
	 * draft: who wrote it and when, the status it suggests, a stale version, and a button to the
	 * draft. `PaperReviewSection` decides when it shows (`showDraftBanner`) and wires the jump.
	 * Sits in a zero-height sticky wrapper right above the review card, so it lines up with the
	 * paper column and takes no space.
	 */
	interface Props {
		show: boolean;
		source: string;
		verdict: string | undefined;
		stale: string | undefined;
		onJump: () => void;
	}

	let { show, source, verdict, stale, onJump }: Props = $props();

	const duration = $derived(prefersReducedMotion.current ? 0 : 200);
</script>

<div class="pointer-events-none sticky bottom-4 z-30 -my-2 h-0">
	{#if show}
		<div
			class="pointer-events-auto absolute right-0 bottom-0 left-0 mx-auto w-fit max-w-full"
			transition:fly={{ y: 16, duration }}
		>
			<div
				class="alert alert-info flex flex-wrap shadow-lg"
				role="status"
				data-testid="review-draft-banner"
				data-tour="paperhub.review.draft-banner"
			>
				<i aria-hidden="true" class="ph-duotone ph-note-pencil text-xl"></i>
				<div class="flex flex-col">
					<span class="font-semibold">{m.reviewDraftBannerTitle()}</span>
					<span class="text-sm">{source}</span>
					{#if verdict || stale}
						<span class="flex flex-wrap gap-x-3 text-sm">
							{#if verdict}<span>{verdict}</span>{/if}
							{#if stale}
								<span class="flex items-center gap-1 font-semibold">
									<i aria-hidden="true" class="ph-duotone ph-warning"></i>
									{stale}
								</span>
							{/if}
						</span>
					{/if}
				</div>
				<button class="btn btn-sm" onclick={onJump}>
					<i aria-hidden="true" class="ph-duotone ph-arrow-down"></i>
					{m.reviewDraftBannerJump()}
				</button>
			</div>
		</div>
	{/if}
</div>
