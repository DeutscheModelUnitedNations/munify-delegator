<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/**
	 * Right after a review went out from the page, the review form is folded away
	 * (`reviewFormCollapsed`), so that the success notice and the way on to the next paper are what
	 * the reviewer sees: this low-key button opens it for another review.
	 */
	interface Props {
		show: boolean;
		onOpen: () => void;
	}

	let { show, onOpen }: Props = $props();
</script>

{#if show}
	<button class="btn btn-ghost self-center" onclick={onOpen} data-testid="review-send-another">
		<i aria-hidden="true" class="ph-duotone ph-pencil-simple-line"></i>
		{m.reviewSendAnother()}
	</button>
{/if}
