<!--
	@component
	Sending the guardian sheet, after its address and guide: the sheet to download and print, and
	saying it is in the post, so the team knows what is on its way.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { logger } from '#lib/logger';
	import { getLocale } from '#lib/paraglide/runtime';
	import GuardianSheetButton from '#lib/components/documents/GuardianSheetButton.svelte';

	interface Props {
		conferenceId: string;
		/** The current sheet, to print again. */
		sheetId: string | undefined;
		/** False while impersonating: nothing is reported. */
		recorded: boolean;
		/** The download would be the person's first, which fixes their answers. */
		freezes?: boolean;
		/** When a supervisor printed the sheet for them, to hand back signed. */
		printedBySupervisorAt?: Date;
	}

	let { conferenceId, sheetId, recorded, freezes = false, printedBySupervisorAt }: Props = $props();

	let busy = $state(false);

	async function reportSent() {
		busy = true;
		try {
			await client.mutate.reportPostalSent({ __args: { conferenceId, sent: true } });
		} catch (error) {
			logger.warn('Reporting the guardian sheet as sent failed', error);
		} finally {
			busy = false;
		}
	}
</script>

<div class="flex flex-col gap-4" data-testid="guardian-post">
	{#if printedBySupervisorAt}
		<div role="status" class="alert alert-info alert-soft" data-testid="printed-by-supervisor">
			<i aria-hidden="true" class="ph-duotone ph-student text-xl"></i>
			<span>
				{m.guardianSheetPrintedBySupervisor({
					date: new Date(printedBySupervisorAt).toLocaleDateString(getLocale())
				})}
			</span>
		</div>
	{/if}
	{#if sheetId}
		<!-- the address box's look -->
		<div class="bg-base-200 rounded-box flex gap-6 p-4">
			<i aria-hidden="true" class="ph-duotone ph-printer text-4xl"></i>
			<div class="flex flex-col items-start gap-3">
				<p class="text-lg">{m.guardianSheetPrintNow()}</p>
				<GuardianSheetButton {conferenceId} {sheetId} {freezes} class="btn btn-secondary" />
			</div>
		</div>
	{/if}
	<div class="border-base-300 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
		<p class="text-base-content/70 text-sm">{m.postalReportSentHint()}</p>
		<button type="button" class="btn btn-primary" disabled={busy || !recorded} onclick={reportSent}>
			<i aria-hidden="true" class="ph-bold ph-check"></i>
			{m.guardianSheetReportSent()}
		</button>
	</div>
</div>
