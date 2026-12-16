<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { noReviewReasonLabel } from '#lib/helpers/noReviewReasons';
	import { noReviewOf, type EditorNoReview } from './reviewDraft';

	/** In the send confirmation: the reason a review without feedback gives, nothing otherwise. */
	interface Props {
		status: string;
		noReview: EditorNoReview;
	}

	let { status, noReview }: Props = $props();

	const reason = $derived(noReviewOf({ status, noReview }).reason);
</script>

{#if reason}
	<p class="text-sm font-semibold" data-testid="no-review-confirm">
		{m.noReviewConfirmReason({ reason: noReviewReasonLabel(reason) })}
	</p>
{/if}
