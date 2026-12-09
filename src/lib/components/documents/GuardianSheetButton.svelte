<!--
	@component
	Downloads a guardian sheet, rendered for this download (`downloadGuardianSheet`): busy meanwhile,
	a toast when it failed, so trying again is one click. The person's own downloads play the guide
	to sending it first (`withGuide`, `passPostalGuide`), and their first one asks before, as it fixes
	their answers (`freezes`).
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { logger } from '#lib/logger';
	import { downloadGuardianSheet } from '#lib/documents/guardianSheetDownload';
	import { passPostalGuide } from '#lib/state/postalGuide.svelte.js';
	import Modal from '#lib/components/Modal.svelte';

	interface Props {
		conferenceId: string;
		sheetId: string;
		class?: string;
		/** The person downloads to send it: the guide comes first, unless passed this visit. */
		withGuide?: boolean;
		/** The person's first download, which fixes their answers: they confirm it first. */
		freezes?: boolean;
		/** After the download was handed to the browser. */
		onDownloaded?: () => void;
	}

	let {
		conferenceId,
		sheetId,
		class: className = 'btn btn-ghost btn-xs',
		withGuide = false,
		freezes = false,
		onDownloaded
	}: Props = $props();

	let busy = $state(false);
	let confirming = $state(false);

	function start() {
		if (freezes) confirming = true;
		else void download();
	}

	async function download() {
		confirming = false;
		if (busy) return;
		if (withGuide && !(await passPostalGuide())) return;
		busy = true;
		try {
			await downloadGuardianSheet({ conferenceId, sheetId });
			onDownloaded?.();
		} catch (error) {
			logger.warn('Downloading the guardian sheet failed', error);
			toast.error(m.guardianSheetDownloadFailed());
		} finally {
			busy = false;
		}
	}
</script>

<button
	type="button"
	class={className}
	disabled={busy}
	onclick={start}
	data-testid="guardian-sheet-download"
>
	{#if busy}
		<span class="loading loading-spinner loading-sm" aria-hidden="true"></span>
	{:else}
		<i aria-hidden="true" class="ph-duotone ph-file-pdf"></i>
	{/if}
	{m.guardianSheetDownload()}
</button>

<Modal bind:open={confirming} title={m.guardianSheetFreezeTitle()}>
	<p>{m.guardianSheetFreezeText()}</p>
	{#snippet action()}
		<button type="button" class="btn" onclick={() => (confirming = false)}>{m.cancel()}</button>
		<button type="button" class="btn btn-primary" onclick={() => void download()}>
			<i aria-hidden="true" class="ph-duotone ph-file-pdf"></i>
			{m.guardianSheetFreezeConfirm()}
		</button>
	{/snippet}
</Modal>
