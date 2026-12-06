<!--
	@component
	Downloads a guardian sheet, rendered for this download (`downloadGuardianSheet`): busy meanwhile,
	a toast when it failed, so trying again is one click. The person's own downloads play the guide
	to sending it first (`withGuide`, `passPostalGuide`).
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { logger } from '#lib/logger';
	import { downloadGuardianSheet } from '#lib/documents/guardianSheetDownload';
	import { passPostalGuide } from '#lib/state/postalGuide.svelte.js';

	interface Props {
		conferenceId: string;
		sheetId: string;
		class?: string;
		/** The person downloads to send it: the guide comes first, unless passed this visit. */
		withGuide?: boolean;
		/** After the download was handed to the browser. */
		onDownloaded?: () => void;
	}

	let {
		conferenceId,
		sheetId,
		class: className = 'btn btn-ghost btn-xs',
		withGuide = false,
		onDownloaded
	}: Props = $props();

	let busy = $state(false);

	async function download() {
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
	onclick={download}
	data-testid="guardian-sheet-download"
>
	{#if busy}
		<span class="loading loading-spinner loading-sm" aria-hidden="true"></span>
	{:else}
		<i aria-hidden="true" class="ph-duotone ph-file-pdf"></i>
	{/if}
	{m.guardianSheetDownload()}
</button>
