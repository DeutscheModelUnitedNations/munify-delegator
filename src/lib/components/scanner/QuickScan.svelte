<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import ScanViewfinder from './ScanViewfinder.svelte';
	import { acceptScan, type ScanAcceptance } from './scanAcceptance';
	import { readAimIdentifier } from './aimIdentifier';
	import { focusAt, openScannerCamera, reportCameraError, showStream } from './camera';
	import { createCameraControls } from './cameraControls.svelte.js';
	import { createCodeCamera, type CameraCode, type CodeOutcome } from './codeCamera.svelte.js';

	interface Props {
		/** Which codes it takes; a refused one is reported, and the camera waits for the next. */
		acceptance: ScanAcceptance;
		/** Called once for the first code the camera reads that is accepted. */
		onscan: (scan: { code: string; userId: string }) => void;
		/** Called when the camera is turned off or cannot start. */
		onclose: () => void;
	}

	let { acceptance, onscan, onclose }: Props = $props();

	let videoElem = $state<HTMLVideoElement>();
	let streaming = $state(false);
	let starting = $state(true);
	let handled = $state<string | null>(null);
	const controls = createCameraControls(() => videoElem);

	async function take(found: CameraCode): Promise<CodeOutcome> {
		const read = readAimIdentifier(found.text.trim());
		const verdict = await acceptScan({
			text: read.code,
			format: read.format ?? found.format,
			acceptance
		});
		if (!verdict.accepted) {
			toast.error(verdict.message);
			return 'refused';
		}
		// one scan per opening: the caller closes the camera or opens it again
		handled = found.text;
		onscan({ code: verdict.code, userId: verdict.userId });
		return 'taken';
	}

	const codeCamera = createCodeCamera({
		video: () => videoElem,
		paused: () => handled !== null,
		take,
		onFailed: (error) => toast.error(m.barcodeDetectError({ error: String(error) }))
	});

	function stopVideo() {
		codeCamera.stop();
		controls.stop();
		streaming = false;
	}

	async function startVideo() {
		if (!videoElem) return;
		try {
			const stream = await openScannerCamera({ facingMode: 'environment' });
			// closed while the browser asked for the camera: nothing left to show it in
			const video = showStream({ stream, video: videoElem });
			if (!video) return;
			await video.play();
			streaming = true;
			void controls.started({ stream });
			codeCamera.start();
		} catch (error) {
			toast.error(reportCameraError(error));
			onclose();
		} finally {
			starting = false;
		}
	}

	onMount(() => {
		// opened from the command palette, by a tap or a key: the camera may beep from now on
		codeCamera.unlockSound();
		void startVideo();
	});
	onDestroy(stopVideo);
</script>

<ScanViewfinder
	bind:videoElem
	{streaming}
	{starting}
	scannedCode={handled}
	scanPromptText={m.quickScanPrompt()}
	canSwitchCamera={false}
	zoom={controls.zoom}
	onzoom={controls.zoomTo}
	torch={controls.torch}
	ontorch={controls.switchLight}
	onswitch={() => {}}
	onstop={() => {
		stopVideo();
		onclose();
	}}
	onstart={() => void startVideo()}
	onfocus={(x, y) => void focusAt({ video: videoElem, x, y })}
	flash={codeCamera.flash}
/>
