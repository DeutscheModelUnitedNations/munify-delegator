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
	import FreezeConfirmModal from './FreezeConfirmModal.svelte';

	interface Props {
		conferenceId: string;
		sheetId: string;
		class?: string;
		/** The person downloads to send it: the guide comes first, unless passed this visit. */
		withGuide?: boolean;
		/** The person's first download, which fixes their answers: they confirm it first. */
		freezes?: boolean;
		/** What the confirmation says, when somebody else than the person downloads. */
		freezeText?: string;
		/** After the download was handed to the browser. */
		onDownloaded?: () => void;
	}

	let {
		conferenceId,
		sheetId,
		class: className = 'btn btn-ghost btn-xs',
		withGuide = false,
		freezes = false,
		freezeText,
		onDownloaded
	}: Props = $props();

	let busy = $state(false);
	let confirming = $state(false);

	function start() {
		if (freezes) confirming = true;
		else void download();
	}

	/** The guide to sending it plays first where it should, and may be left without going on. */
	const guidePassed = () => (withGuide ? passPostalGuide() : Promise.resolve(true));

	async function download() {
		confirming = false;
		if (busy) return;
		if (!(await guidePassed())) return;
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

<FreezeConfirmModal bind:open={confirming} text={freezeText} onConfirm={() => void download()} />
