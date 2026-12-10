<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { inProgressLines, type DraftInProgress } from './reviewsInProgress';

	/**
	 * Marks a paper row other reviewers are working on: who and since when, in a tooltip and for
	 * screen readers. Nothing for a paper nobody else drafts.
	 */
	interface Props {
		drafts: readonly DraftInProgress[] | undefined;
	}

	let { drafts }: Props = $props();

	const lines = $derived(inProgressLines({ drafts: drafts ?? [], now: new Date() }));
</script>

{#if lines.length > 0}
	<span
		class="tooltip tooltip-right"
		data-tip={lines.join('; ')}
		data-testid="review-in-progress-marker"
	>
		<i aria-hidden="true" class="ph-duotone ph-users-three text-warning"></i>
		<span class="sr-only">{m.reviewDraftInProgressMarker()}: {lines.join('; ')}</span>
	</span>
{/if}
