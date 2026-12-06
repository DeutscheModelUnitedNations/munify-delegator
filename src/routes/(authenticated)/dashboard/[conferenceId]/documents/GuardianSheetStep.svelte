<!--
	@component
	The guardian sheet for a minor: the guardians' names, then the guide to sending it
	(`SheetGuide`, until watched to its end once; it can be watched again), which ends in its download, then the sheet to print and have signed (sent in the
	next step, `GuardianPostStep`). Issuing again (other names, a lost sheet) replaces the old sheet, whose scan then
	completes nothing.
-->
<script lang="ts">
	import GuardianSheetButton from '#lib/components/documents/GuardianSheetButton.svelte';
	import { downloadGuardianSheet } from '#lib/documents/guardianSheetDownload';
	import { logger } from '#lib/logger';
	import SheetGuide from './SheetGuide.svelte';
	import { fetchPostalGuideStatus } from '#lib/state/postalGuide.svelte.js';
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { errorToastMessage, markErrorShown } from '#lib/utils/toast';
	import { isPersonName } from '#lib/helpers/personName';

	interface Props {
		conferenceId: string;
		/** The current sheet, if one was issued. */
		sheet:
			| {
					id: string;
					guardianNames: string[];
					received: boolean;
			  }
			| undefined;
		/** False while impersonating: nothing is issued. */
		recorded: boolean;
	}

	let { conferenceId, sheet, recorded }: Props = $props();

	const initial = untrack(() => sheet?.guardianNames ?? []);
	let first = $state(initial[0] ?? '');
	let second = $state(initial[1] ?? '');
	let editing = $state(untrack(() => !sheet));
	let issuing = $state(false);
	// seeds once: whoever watched the guide to its end before sees the issued sheet
	const guideStatus = await fetchPostalGuideStatus();
	/** The guide shows until it was watched to its end once, and after issuing a sheet. */
	let guided = $state(untrack(() => !!sheet && guideStatus.skippable));
	let downloading = $state(false);

	/** The guide's end: renders and downloads the sheet, then shows it as issued. */
	async function download() {
		if (!sheet || downloading) return;
		downloading = true;
		try {
			await downloadGuardianSheet({ conferenceId, sheetId: sheet.id });
			guided = true;
		} catch (error) {
			logger.warn('Downloading the guardian sheet failed', error);
			toast.error(m.guardianSheetDownloadFailed());
		} finally {
			downloading = false;
		}
	}

	const names = $derived([first, second].map((name) => name.trim()).filter(Boolean));
	const valid = $derived(names.length > 0 && names.every((name) => isPersonName(name)));
	/** A typed name that is no name (digits, signs): marked under its field. */
	const wrong = (name: string) => name.trim() !== '' && !isPersonName(name);
	const errorId = $props.id();

	async function issue() {
		if (!valid || issuing) return;
		issuing = true;
		try {
			await client.mutate.issueGuardianSheet({
				__args: { conferenceId, guardianNames: names },
				guardianNames: true
			});
			editing = false;
			guided = false;
		} catch (error) {
			markErrorShown(error);
			toast.error(errorToastMessage(error));
		} finally {
			issuing = false;
		}
	}
</script>

<div class="flex flex-col gap-4" data-testid="guardian-sheet">
	<p>{m.guardianSheetStepIntro()}</p>
	{#if editing}
		<form
			class="flex flex-col gap-3"
			onsubmit={(event) => {
				event.preventDefault();
				void issue();
			}}
		>
			<label class="floating-label">
				<span>{m.guardianSheetGuardian({ number: 1 })}</span>
				<input
					class={['input w-full', wrong(first) && 'input-error']}
					placeholder={m.guardianSheetGuardian({ number: 1 })}
					bind:value={first}
					required
					disabled={!recorded}
					aria-invalid={wrong(first)}
					aria-describedby={wrong(first) ? `${errorId}-1` : undefined}
				/>
			</label>
			{#if wrong(first)}
				<p id="{errorId}-1" class="text-error -mt-2 text-sm">{m.invalidPersonName()}</p>
			{/if}
			<label class="floating-label">
				<span>{m.guardianSheetSecondOptional()}</span>
				<input
					class={['input w-full', wrong(second) && 'input-error']}
					placeholder={m.guardianSheetSecondOptional()}
					bind:value={second}
					disabled={!recorded}
					aria-invalid={wrong(second)}
					aria-describedby={wrong(second) ? `${errorId}-2` : undefined}
				/>
			</label>
			{#if wrong(second)}
				<p id="{errorId}-2" class="text-error -mt-2 text-sm">{m.invalidPersonName()}</p>
			{/if}
			<p class="text-base-content/70 text-sm">{m.guardianSheetNamesHint()}</p>
			<div class="flex justify-end gap-2">
				{#if sheet}
					<button type="button" class="btn btn-ghost" onclick={() => (editing = false)}>
						{m.cancel()}
					</button>
				{/if}
				<button type="submit" class="btn btn-primary" disabled={!valid || issuing || !recorded}>
					{#if issuing}
						<span class="loading loading-spinner loading-sm" aria-hidden="true"></span>
					{:else}
						<i aria-hidden="true" class="ph-duotone ph-file-pdf"></i>
					{/if}
					{m.guardianSheetIssue()}
				</button>
			</div>
		</form>
	{:else if sheet && !guided}
		<SheetGuide onDownload={() => void download()} />
		{#if downloading}
			<p role="status" class="flex items-center gap-2 text-sm">
				<span class="loading loading-spinner loading-sm" aria-hidden="true"></span>
				{m.guardianSheetRendering()}
			</p>
		{/if}
	{:else if sheet}
		<div class="bg-base-200 rounded-box flex flex-col gap-3 p-4">
			<p>
				{m.guardianSheetFor({ names: sheet.guardianNames.join(', ') })}
			</p>
			{#if sheet.received}
				<p role="status" class="alert alert-success alert-soft">
					<i aria-hidden="true" class="ph-duotone ph-check-circle text-xl"></i>
					{m.guardianSheetReceived()}
				</p>
			{/if}
			<div class="flex flex-wrap gap-2">
				<GuardianSheetButton
					{conferenceId}
					sheetId={sheet.id}
					class="btn btn-primary btn-sm"
					withGuide
				/>
				<button
					type="button"
					class="btn btn-ghost btn-sm"
					onclick={() => (editing = true)}
					disabled={!recorded}
				>
					<i aria-hidden="true" class="ph-duotone ph-arrows-clockwise"></i>
					{m.guardianSheetReissue()}
				</button>
				<button
					type="button"
					class="btn btn-ghost btn-sm"
					onclick={() => (guided = false)}
					data-testid="sheet-guide-again"
				>
					<i aria-hidden="true" class="ph-duotone ph-eye"></i>
					{m.guardianSheetGuideAgain()}
				</button>
			</div>
		</div>
	{/if}
	{#if !recorded}
		<p role="status" class="alert alert-info alert-soft">{m.documentImpersonatingNoSign()}</p>
	{/if}
</div>
