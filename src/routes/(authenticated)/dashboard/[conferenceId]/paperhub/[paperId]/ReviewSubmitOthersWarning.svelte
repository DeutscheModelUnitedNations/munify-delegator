<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/** In the confirmation before sending a review: who else is still working on one. */
	interface Props {
		lines: string[];
	}

	let { lines }: Props = $props();
</script>

{#if lines.length > 0}
	<div class="alert alert-warning" data-testid="review-submit-others-working">
		<i aria-hidden="true" class="ph-duotone ph-users-three"></i>
		<div class="flex flex-col gap-1">
			<span>{m.reviewSubmitOthersWorking()}</span>
			{#each lines as line (line)}
				<span>{line}</span>
			{/each}
		</div>
	</div>
{/if}
