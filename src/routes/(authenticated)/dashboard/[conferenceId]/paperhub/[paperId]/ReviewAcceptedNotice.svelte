<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/**
	 * On an accepted paper the review form is folded away (`reviewFormCollapsed`), so that no
	 * review goes out by mistake: this says why and opens it on request.
	 */
	interface Props {
		show: boolean;
		onOpen: () => void;
	}

	let { show, onOpen }: Props = $props();
</script>

{#if show}
	<div class="alert alert-success" data-testid="review-accepted-collapsed">
		<i aria-hidden="true" class="ph-duotone ph-check-circle"></i>
		<span>{m.reviewPaperAlreadyAccepted()}</span>
		<button class="btn btn-sm" onclick={onOpen} data-testid="review-write-new">
			<i aria-hidden="true" class="ph-duotone ph-pencil-simple-line"></i>
			{m.reviewWriteNew()}
		</button>
	</div>
{/if}
