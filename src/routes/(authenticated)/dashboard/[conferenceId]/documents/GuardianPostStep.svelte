<!--
	@component
	Sending the guardian sheet: the conference's address, the sheet again, and saying it is in the
	post, so the team knows what is on its way.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { logger } from '#lib/logger';
	import PdfLink from '#lib/components/documents/PdfLink.svelte';
	import AddressBox from './AddressBox.svelte';

	interface Props {
		conferenceId: string;
		pdfFile: { url: string; fileName: string | null } | null;
		/** False while impersonating: nothing is reported. */
		recorded: boolean;
	}

	let { conferenceId, pdfFile, recorded }: Props = $props();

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
		{#if pdfFile}
			<PdfLink file={pdfFile} class="btn btn-ghost btn-sm justify-self-start" />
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
