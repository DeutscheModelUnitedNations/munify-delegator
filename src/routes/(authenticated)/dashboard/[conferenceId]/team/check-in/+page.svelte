<script lang="ts">
	import { logger } from '#lib/logger';
	import { untrack } from 'svelte';
	import BinRow from './BinRow.svelte';
	import Modal from '#lib/components/Modal.svelte';
	import { buildNametagQrPdf } from '#lib/api/nametagQrPdf';
	import { buildNametagSheetsPdf } from '#lib/api/nametagSheetsPdf';
	import { downloadPDF } from '#lib/utils/downloadHelpers';
	import { binTone, buildSheets } from './nametagSheets';
	import { loadSheetAssets } from '#lib/api/nametagSheetImages';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import { z } from 'zod';
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import Form from '#lib/components/form/Form.svelte';
	import FormTextInput from '#lib/components/form/FormTextInput.svelte';
	import { genericPromiseToastMessages, errorToastMessage } from '#lib/utils/toast';
	import type { PageProps } from './$types';

	let { params: routeParams }: PageProps = $props();
	// Read once: the team shell keys each page by its pathname, so this instance never changes
	// conference (a live read re-runs the queries of a page being torn down, #575).
	const conferenceId = untrack(() => routeParams.conferenceId);

	const schema = z.object({ nametagBinCount: z.number().int().min(1).max(20) });

	// seeds the form once; re-reading it while someone types would discard their edit
	const stored = await client.query.conference({
		__args: { id: conferenceId },
		nametagBinCount: true
	});

	const form = superForm(
		defaults({ nametagBinCount: stored.nametagBinCount }, zod4Client(schema)),
		{
			SPA: true,
			resetForm: false,
			validationMethod: 'oninput',
			validators: zod4Client(schema),
			onError: (e) => toast.error(errorToastMessage(e.result.error)),
			async onUpdate({ form: validated }) {
				if (!validated.valid) return;
				const promise = client.mutate.updateConference({
					__args: { id: conferenceId, nametagBinCount: validated.data.nametagBinCount },
					id: true
				});
				toast.promise(promise, genericPromiseToastMessages);
				await promise;
			}
		}
	);
	const formData = $derived(form.form);

	// The split follows the input, so the team sees what a count would do before saving it. An
	// invalid input keeps showing the last valid one.
	let previewCount = $state(stored.nametagBinCount);
	$effect(() => {
		const count = $formData.nametagBinCount;
		if (schema.shape.nametagBinCount.safeParse(count).success) previewCount = count;
	});

	const bins = $derived(
		await client.liveQuery.nametagBins({
			__args: { conferenceId, binCount: previewCount },
			index: true,
			fromLetter: true,
			toLetter: true,
			nationParticipants: true,
			otherParticipants: true,
			participants: true
		})
	);
	let downloading = $state(false);

	/** One sign per table: the letters big, the nations, non-state actors and roles below. */
	async function downloadSheets() {
		downloading = true;
		try {
			const [assets, sheets] = await Promise.all([
				loadSheetAssets(conferenceId),
				buildSheets({ conferenceId, binCount: previewCount, bins })
			]);
			downloadPDF({
				bytes: await buildNametagSheetsPdf({ sheets, ...assets }),
				filename: 'nametag-tables.pdf'
			});
		} catch (error) {
			reportDownloadError(error);
		} finally {
			downloading = false;
		}
	}

	let downloadingQr = $state(false);
	let previewOpen = $state(false);

	/** The sheet for the entrance: a QR code to the page that tells everyone where to go. */
	async function downloadQr() {
		downloadingQr = true;
		try {
			const assets = await loadSheetAssets(conferenceId);
			downloadPDF({
				bytes: await buildNametagQrPdf({
					url: `${location.origin}/dashboard/${conferenceId}/check-in`,
					prompt: m.nametagQrPrompt(),
					...assets
				}),
				filename: 'check-in-qr.pdf'
			});
		} catch (error) {
			reportDownloadError(error);
		} finally {
			downloadingQr = false;
		}
	}

	function reportDownloadError(error: unknown) {
		logger.error('Check-in failed', error);
		toast.error(errorToastMessage(error));
	}

	const totalParticipants = $derived(bins.reduce((sum, bin) => sum + bin.participants, 0) || 1);
</script>

<div class="flex w-full flex-col gap-6 py-4 sm:px-4 md:p-8">
	<div
		class="card bg-base-200 flex flex-col gap-6 p-4 sm:p-5 md:flex-row md:items-start md:gap-10"
		data-tour="team.checkIn.bin-count"
	>
		<div class="flex min-w-0 grow flex-col gap-2">
			<h3 class="flex items-center gap-2 text-lg font-bold">
				<i aria-hidden="true" class="ph-duotone ph-identification-badge"></i>
				{m.onSiteCheckIn()}
			</h3>
			<p class="text-base-content/70 max-w-3xl">{m.onSiteCheckInDescription()}</p>
			<p class="text-base-content/70 max-w-3xl">{m.nametagBinCountHint()}</p>
		</div>
		<Form {form} class="w-full shrink-0 md:w-72">
			<FormTextInput {form} name="nametagBinCount" type="number" label={m.nametagBinCount()} />
		</Form>
	</div>

	<div class="card bg-base-200 flex flex-col gap-5 p-4 sm:p-5">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h3 class="text-lg font-bold">{m.nametagBinsTitle()}</h3>
			<div class="flex flex-wrap gap-2" data-tour="team.checkIn.downloads">
				<button class="btn btn-sm" onclick={downloadQr} disabled={downloadingQr}>
					<i aria-hidden="true" class="ph-duotone ph-qr-code"></i>
					{m.nametagQrDownload()}
					{#if downloadingQr}<span class="loading loading-spinner loading-xs"></span>{/if}
				</button>
				<button class="btn btn-sm" onclick={() => (previewOpen = true)}>
					<i aria-hidden="true" class="ph-duotone ph-eye"></i>
					{m.nametagQrPreviewButton()}
				</button>
				<button class="btn btn-sm" onclick={downloadSheets} disabled={downloading}>
					<i aria-hidden="true" class="ph-duotone ph-file-pdf"></i>
					{m.nametagSheetsDownload()}
					{#if downloading}<span class="loading loading-spinner loading-xs"></span>{/if}
				</button>
			</div>
		</div>

		<div class="bg-base-300 flex h-3 w-full overflow-hidden rounded-full">
			{#each bins.filter((bin) => bin.participants > 0) as bin (bin.index)}
				<div
					class="{binTone(bin.index).bar} border-base-200 border-r-2 last:border-r-0"
					style:width="{(bin.participants / totalParticipants) * 100}%"
					title="{m.nametagBinTable()} {bin.index + 1}: {bin.participants}"
				></div>
			{/each}
		</div>

		<div class="flex flex-col gap-2" data-tour="team.checkIn.tables">
			{#each bins as bin (bin.index)}
				<BinRow {bin} {conferenceId} binCount={previewCount} />
			{/each}
		</div>
	</div>
</div>

<Modal bind:open={previewOpen} title={m.nametagQrPreview()}>
	<!-- the page the QR code leads to, as it looks on a phone -->
	<iframe
		title={m.nametagQrPreview()}
		src="/dashboard/{conferenceId}/check-in"
		class="border-base-300 mx-auto block h-[70vh] w-full max-w-sm rounded-box border"
	></iframe>
</Modal>
