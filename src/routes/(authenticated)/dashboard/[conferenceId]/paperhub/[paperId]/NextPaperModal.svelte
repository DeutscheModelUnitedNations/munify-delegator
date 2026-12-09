<script lang="ts">
	import Modal from '#lib/components/Modal.svelte';
	import { m } from '#lib/paraglide/messages';

	/**
	 * After a review went out without a puzzle piece and another paper of the agenda item waits:
	 * asks whether to go straight on. Same way on as `ReviewSentNotice`'s button, which stays.
	 */
	interface Props {
		open: boolean;
		onNext: () => void;
		onclose: () => void;
	}

	let { open = $bindable(), onNext, onclose }: Props = $props();

	const stay = () => {
		open = false;
		onclose();
	};

	const next = () => {
		open = false;
		onNext();
	};
</script>

<Modal bind:open {onclose} title={m.nextPaperDialogTitle()}>
	<div class="flex items-center gap-3" data-testid="next-paper-dialog">
		<i aria-hidden="true" class="ph-duotone ph-check-circle text-4xl text-success"></i>
		<p>{m.nextPaperDialogQuestion()}</p>
	</div>

	{#snippet action()}
		<div class="flex gap-2">
			<button class="btn btn-ghost" onclick={stay}>{m.stayOnPaper()}</button>
			<!-- svelte-ignore a11y_autofocus -->
			<button class="btn btn-primary" autofocus onclick={next} data-testid="next-paper-dialog-next">
				<i aria-hidden="true" class="ph-duotone ph-caret-double-right"></i>
				{m.goToNextPaper()}
			</button>
		</div>
	{/snippet}
</Modal>
