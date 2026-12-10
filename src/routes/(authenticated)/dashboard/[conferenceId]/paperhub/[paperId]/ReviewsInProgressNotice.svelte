<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/**
	 * Who else is working on a review of the paper (`reviewsInProgress.ts`), so that it is not
	 * reviewed twice. Before the reviewer writes a draft of their own it asks first (`asking`):
	 * the editor opens once they choose to write one anyway. Also tells the reviewer when somebody
	 * else sent a review since they began their draft (`overtaken`).
	 */
	interface Props {
		lines: string[];
		asking: boolean;
		overtaken: boolean;
		onStartAnyway: () => void;
	}

	let { lines, asking, overtaken, onStartAnyway }: Props = $props();
</script>

{#if overtaken}
	<div class="alert alert-warning" role="alert" data-testid="review-draft-overtaken">
		<i aria-hidden="true" class="ph-duotone ph-clock-countdown"></i>
		<span>{m.reviewDraftOvertaken()}</span>
	</div>
{/if}
{#if lines.length > 0}
	<div
		class="alert {asking ? 'alert-warning' : 'alert-info'}"
		role={asking ? 'alert' : undefined}
		data-testid="reviews-in-progress"
	>
		<i aria-hidden="true" class="ph-duotone ph-users-three"></i>
		<div class="flex flex-col gap-1">
			<span class="font-bold">{m.reviewDraftsInProgressTitle()}</span>
			{#each lines as line (line)}
				<span>{line}</span>
			{/each}
			<span class="text-sm">{m.reviewDraftsInProgressHint()}</span>
		</div>
		{#if asking}
			<button class="btn btn-sm" onclick={onStartAnyway} data-testid="review-start-anyway">
				<i aria-hidden="true" class="ph-duotone ph-pencil-simple-line"></i>
				{m.reviewDraftStartAnyway()}
			</button>
		{/if}
	</div>
{/if}
