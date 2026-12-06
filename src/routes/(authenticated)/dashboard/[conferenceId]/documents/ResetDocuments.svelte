<!--
	@component
	Starting the application documents over (`resetMyDocuments`), offered while the guardian sheet was
	never downloaded by the person: their signatures are taken back, their answers and sheet
	discarded, and every step asked again.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import Modal from '#lib/components/Modal.svelte';
	import { client } from '#lib/api/rumbleClient/client';
	import { logger } from '#lib/logger';
	import { m } from '#lib/paraglide/messages';
	import { genericPromiseToastMessages } from '#lib/utils/toast';

	interface Props {
		conferenceId: string;
		/** Everything was discarded: the flow starts over. */
		onReset: () => void;
	}

	let { conferenceId, onReset }: Props = $props();

	let open = $state(false);
	let resetting = $state(false);

	async function reset() {
		resetting = true;
		const promise = client.mutate.resetMyDocuments({
			__args: { conferenceId },
			postalInfoRead: true,
			postalConfirmedDetails: true,
			postalConfirmedOfAge: true
		});
		toast.promise(promise, genericPromiseToastMessages);
		try {
			await promise;
			open = false;
			onReset();
		} catch (error) {
			logger.warn('Resetting the application documents failed', error);
		} finally {
			resetting = false;
		}
	}
</script>

<div
	class="border-base-300 flex flex-wrap items-center justify-between gap-2 border-t pt-4"
	data-testid="documents-reset"
>
	<p class="text-base-content/70 text-sm">{m.documentsResetHint()}</p>
	<button type="button" class="btn btn-error btn-sm" onclick={() => (open = true)}>
		<i aria-hidden="true" class="ph-duotone ph-arrow-counter-clockwise"></i>
		{m.documentsReset()}
	</button>
</div>

<Modal bind:open title={m.documentsResetTitle()}>
	<p>{m.documentsResetText()}</p>
	{#snippet action()}
		<button type="button" class="btn" onclick={() => (open = false)}>{m.cancel()}</button>
		<button type="button" class="btn btn-error" disabled={resetting} onclick={reset}>
			{m.documentsResetConfirm()}
		</button>
	{/snippet}
</Modal>
