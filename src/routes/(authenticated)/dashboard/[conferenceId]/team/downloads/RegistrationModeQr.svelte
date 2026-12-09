<script lang="ts">
	import { buildNametagQrPdf } from '#lib/api/nametagQrPdf';
	import { downloadPDF } from '#lib/utils/downloadHelpers';
	import { m } from '#lib/paraglide/messages';
	import { loadSheetAssets } from '#lib/api/nametagSheetImages';
	import DownloadButton from './DownloadButton.svelte';

	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	/** A sheet whose QR code opens the participant's registration mode screen. */
	async function download() {
		const assets = await loadSheetAssets(conferenceId);
		downloadPDF({
			bytes: await buildNametagQrPdf({
				url: `${location.origin}/dashboard/${conferenceId}/registration-mode`,
				prompt: m.registrationModeQrPrompt(),
				...assets
			}),
			filename: 'registration-mode-qr.pdf'
		});
	}
</script>

<DownloadButton
	onclick={download}
	title={m.registrationModeQrDownload()}
	icon="ph-duotone ph-qr-code"
/>
