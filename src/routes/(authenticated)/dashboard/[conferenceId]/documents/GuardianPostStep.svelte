<!--
	@component
	Sending the guardian sheet: the conference's address, the sheet again, and saying it is in the
	post, so the team knows what is on its way.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { logger } from '#lib/logger';
	import GuardianSheetButton from '#lib/components/documents/GuardianSheetButton.svelte';
	import AddressBox from './AddressBox.svelte';

	interface Props {
		conferenceId: string;
		/** The current sheet, to print again. */
		sheetId: string | undefined;
		/** False while impersonating: nothing is reported. */
		recorded: boolean;
	}

	let { conferenceId, sheetId, recorded }: Props = $props();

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
	<p>{m.guardianSheetPost()}</p>
	<div class="grid items-start gap-6 lg:grid-cols-2">
		<AddressBox {conferenceId} />
		{#if sheetId}
			<!-- the address box's look, beside it -->
			<div class="bg-base-200 rounded-box flex gap-6 p-4">
				<i aria-hidden="true" class="ph-duotone ph-printer text-4xl"></i>
				<div class="flex flex-col items-start gap-3">
					<p class="text-lg">{m.guardianSheetPrintAgain()}</p>
					<GuardianSheetButton {conferenceId} {sheetId} class="btn btn-secondary" withGuide />
				</div>
			</div>
		{/if}
	</div>
	<div class="border-base-300 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
		<p class="text-base-content/70 text-sm">{m.postalReportSentHint()}</p>
		<button type="button" class="btn btn-primary" disabled={busy || !recorded} onclick={reportSent}>
			<i aria-hidden="true" class="ph-bold ph-check"></i>
			{m.guardianSheetReportSent()}
		</button>
	</div>
</div>
