<!--
	@component
	The guardian sheet for a minor: the guardians' names, then the sheet to print, have signed and
	send by post. Issuing again (other names, a lost sheet) replaces the old sheet, whose scan then
	completes nothing.
-->
<script lang="ts">
	import PdfLink from '#lib/components/documents/PdfLink.svelte';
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
					guardianNames: string[];
					pdfFile: { url: string; fileName: string | null } | null;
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

	const names = $derived([first, second].map((name) => name.trim()).filter(Boolean));
	const valid = $derived(names.length > 0 && names.every((name) => isPersonName(name)));

	async function issue() {
		if (!valid || issuing) return;
		issuing = true;
		try {
			await client.mutate.issueGuardianSheet({
				__args: { conferenceId, guardianNames: names },
				guardianNames: true
			});
			editing = false;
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
					class="input w-full"
					placeholder={m.guardianSheetGuardian({ number: 1 })}
					bind:value={first}
					required
					disabled={!recorded}
				/>
			</label>
			<label class="floating-label">
				<span>{m.guardianSheetSecondOptional()}</span>
				<input
					class="input w-full"
					placeholder={m.guardianSheetSecondOptional()}
					bind:value={second}
					disabled={!recorded}
				/>
			</label>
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
				{#if sheet.pdfFile}
					<PdfLink file={sheet.pdfFile} class="btn btn-primary btn-sm" />
				{:else}
					<span class="text-base-content/70 text-sm">{m.guardianSheetPdfMissing()}</span>
				{/if}
				<button
					type="button"
					class="btn btn-ghost btn-sm"
					onclick={() => (editing = true)}
					disabled={!recorded}
				>
					<i aria-hidden="true" class="ph-duotone ph-arrows-clockwise"></i>
					{m.guardianSheetReissue()}
				</button>
			</div>
			<p class="text-base-content/70 text-sm">{m.guardianSheetPost()}</p>
		</div>
	{/if}
	{#if !recorded}
		<p role="status" class="alert alert-info alert-soft">{m.documentImpersonatingNoSign()}</p>
	{/if}
</div>
