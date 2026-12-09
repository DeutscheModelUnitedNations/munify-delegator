<!--
	@component
	What a supervisor does with the students they ticked: print their guardian sheets as one PDF
	(asking first when that fixes somebody's answers), and say which are in the post.
-->
<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { logger } from '#lib/logger';
	import { downloadGuardianSheets } from '#lib/documents/guardianSheetDownload';
	import { MAX_SHEETS_PER_DOWNLOAD } from '#lib/documents/guardianSheetPaths';
	import FreezeConfirmModal from '#lib/components/documents/FreezeConfirmModal.svelte';
	import { sendable, sheetIdOf, type StudentProgressRow } from './studentProgress';

	interface Props {
		conferenceId: string;
		chosen: readonly StudentProgressRow[];
		busy: boolean;
		onReport: (participantIds: string[]) => void;
	}

	let { conferenceId, chosen, busy, onReport }: Props = $props();

	const toReport = $derived(chosen.filter(sendable));
	/** Downloading fixes the answers of those nobody printed for yet. */
	const freezes = $derived(chosen.some((row) => row.sheet.state === 'READY'));
	const tooMany = $derived(chosen.length > MAX_SHEETS_PER_DOWNLOAD);

	let downloading = $state(false);
	let allPages = $state(false);
	let confirming = $state(false);

	function start() {
		if (freezes) confirming = true;
		else void download();
	}

	async function download() {
		confirming = false;
		const sheetIds = chosen.flatMap((row) => sheetIdOf(row) ?? []);
		downloading = true;
		try {
			await downloadGuardianSheets({ conferenceId, sheetIds, allPages });
		} catch (error) {
			logger.warn('Downloading the students’ guardian sheets failed', error);
			toast.error(m.guardianSheetDownloadFailed());
		} finally {
			downloading = false;
		}
	}
</script>

<div class="border-base-300 mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
	<div class="flex flex-col gap-1">
		<p>{m.postalStudentsSelected({ count: chosen.length })}</p>
		{#if tooMany}
			<p class="text-warning text-sm">
				{m.studentDocumentsTooMany({ max: MAX_SHEETS_PER_DOWNLOAD })}
			</p>
		{/if}
	</div>
	<div class="flex flex-wrap items-center gap-3">
		<label class="label cursor-pointer gap-2 text-sm">
			<input type="checkbox" class="checkbox checkbox-sm" bind:checked={allPages} />
			{m.studentDocumentsAllPages()}
		</label>
		<button
			type="button"
			class="btn btn-secondary"
			disabled={busy || downloading || chosen.length === 0 || tooMany}
			onclick={start}
			data-testid="student-sheets-download"
		>
			<i
				aria-hidden="true"
				class={downloading ? 'loading loading-spinner loading-sm' : 'ph-duotone ph-printer'}
			></i>
			{m.studentDocumentsDownloadSheets({ count: chosen.length })}
		</button>
		<button
			type="button"
			class="btn btn-primary"
			disabled={busy || toReport.length === 0}
			onclick={() => onReport(toReport.map((row) => row.participantId))}
		>
			<i aria-hidden="true" class="ph-bold ph-check"></i>
			{m.studentDocumentsReportSent({ count: toReport.length })}
		</button>
	</div>
</div>

<FreezeConfirmModal
	bind:open={confirming}
	title={m.studentDocumentsFreezeTitle()}
	text={m.studentDocumentsFreezeText()}
	onConfirm={() => void download()}
/>
