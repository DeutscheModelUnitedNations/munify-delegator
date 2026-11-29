<script lang="ts">
	import { logger } from '#lib/logger';
	import { BarcodeDetector, type BarcodeFormat } from 'barcode-detector';
	import { onDestroy, onMount, tick, untrack, type Snippet } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { readAimIdentifier } from './aimIdentifier';
	import { createPersistedState } from '#lib/state/persistedState.svelte.js';
	import { m } from '#lib/paraglide/messages';
	import ScanSearchBar from './ScanSearchBar.svelte';
	import ScanSuggestions from './ScanSuggestions.svelte';
	import ScanViewfinder from './ScanViewfinder.svelte';
	import {
		codeToSubmit,
		looksLikeUserId,
		navigateSuggestions,
		type UserSuggestion
	} from './suggestions';
	import { searchUsers } from './userSearch';
	import { acceptScan, type ScanAcceptance } from './scanAcceptance';
	import { focusAt, openScannerCamera } from './camera';
	import { createCameraControls } from './cameraControls.svelte.js';
	import { createPageCamera, type CameraPage } from './pageCamera.svelte.js';

	interface Props {
		/** Barcode formats to detect */
		barcodeFormats?: BarcodeFormat[];
		/**
		 * Which codes the scanner takes. Every code read or typed is checked against it, its signature
		 * included, before it reaches `scannedCode`; a refused one is reported and dropped.
		 */
		acceptance: ScanAcceptance;
		/** Key the scanner remembers whether the camera was on under, to turn it back on next time */
		persistKey: string;
		/** Conference whose people the search box suggests first */
		conferenceId: string;
		/** Placeholder for manual input field */
		manualPlaceholder?: string;
		/** Prompt shown while camera is scanning */
		scanPromptText?: string;
		/**
		 * The accepted code (`ScanVerdict`): the bare signed code, which the server checks again, or
		 * the user id as it was read or picked. Two-way bindable (nullable for queryParameters
		 * compatibility); `userIdOfCode` gives the user it leads to.
		 */
		scannedCode: string | null;
		/** Shown beside the camera, e.g. the person the code leads to */
		result?: Snippet;
		/** Shown under the camera, e.g. who was scanned before */
		belowCamera?: Snippet;
		/** Laid over the camera's top left corner, on and off, e.g. what it reads */
		cameraOverlay?: Snippet;
		/**
		 * Hides the search box and the camera, which keep running, while the result needs the
		 * person's attention. The search box gets the focus back when they return.
		 */
		collapsed?: boolean;
		/**
		 * Keeps a whole page the camera read (`pageCamera`): given, the camera is a scanner the pages
		 * are slid under, one after the other, and hands each on here instead of to `scannedCode`.
		 * Answers what a person has to look at, if anything: the camera sounds and goes on.
		 */
		takePage?: (page: CameraPage) => Promise<string | undefined>;
		/** A photo the camera took that came to no page (no readable code, one refused). */
		onPageProblem?: (message: string) => void;
	}

	let {
		barcodeFormats = ['qr_code', 'code_128'],
		acceptance,
		persistKey,
		conferenceId,
		manualPlaceholder = '',
		scanPromptText = '',
		scannedCode = $bindable<string | null>(''),
		result,
		belowCamera,
		cameraOverlay,
		collapsed = false,
		takePage,
		onPageProblem
	}: Props = $props();

	// Internal state
	let availableVideoDevices: MediaDeviceInfo[] = $state([]);
	let facingMode = $state<'environment' | 'user'>('environment');
	let videoElem = $state<HTMLVideoElement>();
	let streaming = $state(false);
	let starting = $state(false);
	const controls = createCameraControls(() => videoElem);
	// The storage key and the formats are configuration fixed for the scanner's lifetime.
	let cameraWanted = createPersistedState({ key: untrack(() => persistKey), initial: false });
	let manualInputElem = $state<HTMLInputElement>();
	let query = $state('');
	let suggestions = $state<UserSuggestion[]>([]);
	let highlighted = $state(-1);
	let searching = $state(false);
	let searchSequence = 0;
	/**
	 * The code scanned last, ignored until it has left the picture: the stream keeps running between
	 * scans, so the paper still held up after a reset would otherwise be scanned again at once.
	 */
	let blockedCode: string | null = null;
	let detecting = false;
	/** Set while a code is being checked, so the next one waits for the verdict. */
	let checking = false;
	/** Whether the camera was opened to read whole pages. */
	let streamedForPage = false;
	const readsPages = $derived(takePage !== undefined);

	const pageCamera = createPageCamera({
		video: () => videoElem,
		async accept(text) {
			const verdict = await acceptScan({ text, format: 'qr_code', acceptance });
			return verdict.accepted ? { code: verdict.code } : { refused: verdict.message };
		},
		onPage: async (page) => takePage?.(page),
		onProblem: (message) => onPageProblem?.(message),
		onFailed(error) {
			logger.error('The page reader failed', error);
			toast.error(m.paperCameraFailed());
		}
	});

	// Created on first use: the polyfill cannot be constructed during SSR
	let barcodeDetector: BarcodeDetector | undefined;

	// --- Camera / Scanner functions ---

	/** The camera error messages, by the `DOMException` names browsers use for each failure. */
	const cameraErrorMessages: Record<string, () => string> = {
		NotAllowedError: m.cameraAccessDenied,
		PermissionDeniedError: m.cameraAccessDenied,
		NotFoundError: m.noCameraFound,
		NotReadableError: m.cameraInUse,
		TrackStartError: m.cameraInUse,
		OverconstrainedError: m.cameraConstraintsError,
		AbortError: m.cameraAborted
	};

	function cameraErrorMessage(error: unknown): string {
		if (error instanceof DOMException) {
			return (cameraErrorMessages[error.name] ?? m.cameraFailed)();
		}
		if (error instanceof Error) return m.cameraGenericError({ error: error.message });
		return m.cameraFailed();
	}

	/** Reads the cameras present. Browsers only list them (with ids) once camera access was granted. */
	async function refreshVideoDevices() {
		const devices = await navigator.mediaDevices.enumerateDevices();
		availableVideoDevices = devices.filter((device) => device.kind === 'videoinput');
	}

	/** Starts the stream in the video element, unless the browser offers no camera here. */
	async function openCamera(video: HTMLVideoElement) {
		// Browsers only expose `mediaDevices` on secure contexts (HTTPS or localhost)
		if (!navigator.mediaDevices) {
			toast.error(m.cameraInsecureContext());
			cameraWanted.current = false;
			return;
		}
		streamedForPage = readsPages;
		const stream = await openScannerCamera({ facingMode, page: streamedForPage });
		video.srcObject = stream;
		await video.play();
		streaming = true;
		controls.started(stream);
		cameraWanted.current = true;
		await refreshVideoDevices();
	}

	async function startVideo() {
		if (!videoElem || starting) return;
		starting = true;
		try {
			stopVideo();
			await openCamera(videoElem);
		} catch (error) {
			logger.error('Error accessing camera', error);
			toast.error(cameraErrorMessage(error));
			// Do not retry on every visit when the camera is denied or missing
			cameraWanted.current = false;
		} finally {
			starting = false;
		}
	}

	/** Flips between the outward facing and the selfie camera. */
	function switchCamera() {
		facingMode = facingMode === 'environment' ? 'user' : 'environment';
		startVideo();
	}

	function stopVideo() {
		controls.stop();
		streaming = false;
	}

	function turnCameraOff() {
		stopVideo();
		cameraWanted.current = false;
	}

	/** The video element once it shows a picture and no detection is running (only called while streaming). */
	function videoToDetect() {
		if (detecting || !videoElem) return undefined;
		return videoElem.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA ? videoElem : undefined;
	}

	/** The code in the picture that is not the one scanned last, if there is one. */
	async function detectNewCode(video: HTMLVideoElement) {
		barcodeDetector ??= new BarcodeDetector({ formats: barcodeFormats });
		const codes = (await barcodeDetector.detect(video)).filter((barcode) => !!barcode.rawValue);
		if (!codes.some((barcode) => barcode.rawValue === blockedCode)) blockedCode = null;
		return codes.find((barcode) => barcode.rawValue !== blockedCode);
	}

	/**
	 * Hands a code on once it is accepted; a refused one is reported and dropped. `format` is what
	 * the code was read as, `null` for one typed or picked by hand.
	 */
	// fallow-ignore-next-line complexity
	async function take({ text, format }: { text: string; format: string | null }) {
		if (checking) return;
		checking = true;
		try {
			const verdict = await acceptScan({ text, format, acceptance });
			if (!verdict.accepted) {
				toast.error(verdict.message);
				return;
			}
			// The scan may have been answered by hand while it was being checked
			if (!scannedCode) scannedCode = verdict.code;
		} finally {
			checking = false;
		}
	}

	async function acceptScanned(barcode: { rawValue: string; format: string } | undefined) {
		// The scan may have been answered by hand while the detector was running
		if (!barcode || scannedCode || checking) return;
		// Blocked at once, so a refused code is reported once rather than on every frame
		blockedCode = barcode.rawValue;
		await take({ text: barcode.rawValue, format: barcode.format });
	}

	// fallow-ignore-next-line complexity
	async function scanForCode() {
		const video = videoToDetect();
		if (!video) return;
		detecting = true;
		try {
			acceptScanned(await detectNewCode(video));
		} catch (error) {
			toast.error(m.barcodeDetectError({ error: String(error) }));
		} finally {
			detecting = false;
		}
	}

	function clearSearch() {
		query = '';
		suggestions = [];
		highlighted = -1;
		searchSequence += 1;
		searching = false;
	}

	function submitCode(text: string) {
		// a keyboard scanner may put the kind of code it read in front of what it types
		const read = readAimIdentifier(text);
		clearSearch();
		manualInputElem?.blur();
		void take({ text: read.code, format: read.format });
	}

	function submitManual() {
		const typed = query.trim();
		const code = readAimIdentifier(typed).format
			? typed
			: codeToSubmit({ text: query, suggestions, highlighted });
		if (code) submitCode(code);
	}

	function onInputKeydown(event: KeyboardEvent) {
		const move = navigateSuggestions({ key: event.key, highlighted, count: suggestions.length });
		if (!move) return;
		event.preventDefault();
		highlighted = move.highlighted;
		if (move.close) {
			event.stopPropagation();
			suggestions = [];
		}
	}

	// --- Effects ---

	// Scan codes while streaming and no code is being handled
	$effect(() => {
		if (!streaming || readsPages || scannedCode) return;
		const intervalId = setInterval(scanForCode, 300);
		return () => clearInterval(intervalId);
	});

	// Read pages while streaming, one after the other, also while one person's are shown
	$effect(() => {
		if (!streaming || !readsPages) return;
		untrack(() => pageCamera.start());
		return () => pageCamera.stop();
	});

	// Reading whole pages may want another stream (`openScannerCamera`)
	$effect(() => {
		if (streaming && readsPages !== streamedForPage) untrack(() => void startVideo());
	});

	// Suggest people while typing, once the typing pauses; a scanned id needs no search
	$effect(() => {
		const text = query.trim();
		if (!text || looksLikeUserId(text) || readAimIdentifier(text).format) {
			suggestions = [];
			highlighted = -1;
			searching = false;
			return;
		}
		const sequence = ++searchSequence;
		searching = true;
		const timeoutId = setTimeout(async () => {
			try {
				const found = await searchUsers({ conferenceId, term: text });
				if (sequence !== searchSequence) return;
				suggestions = found;
				highlighted = -1;
			} catch (error) {
				logger.error('User search failed', error);
			} finally {
				if (sequence === searchSequence) searching = false;
			}
		}, 80);
		return () => clearTimeout(timeoutId);
	});

	onMount(() => {
		if (cameraWanted.current) startVideo();
	});

	// A hand scanner types into the search box, so it has to hold the focus again once it is shown
	let wasCollapsed = false;
	$effect(() => {
		const hidden = collapsed;
		if (wasCollapsed && !hidden) {
			void tick().then(() => manualInputElem?.focus());
		}
		wasCollapsed = hidden;
	});

	onDestroy(stopVideo);

	// --- Exposed API ---

	/** Clears the code and readies the scanner for the next one; the camera keeps running. */
	export function reset() {
		scannedCode = null;
		clearSearch();
		if (manualInputElem) {
			// A hand scanner types into the field, but on a phone focusing it would pop the keyboard
			if (!streaming) manualInputElem.focus();
		}
	}
</script>

<div class="flex w-full min-w-0 flex-col gap-4 md:gap-6">
	<!-- Search by name, email or id; also where a hand scanner types -->
	<div class="relative w-full" class:hidden={collapsed} data-tour="scanner.search">
		<ScanSearchBar
			bind:value={query}
			bind:inputElem={manualInputElem}
			busy={searching}
			onsubmit={submitManual}
			role="combobox"
			aria-expanded={suggestions.length > 0}
			aria-controls="scanner-suggestions-{persistKey}"
			aria-autocomplete="list"
			onkeydown={onInputKeydown}
			placeholder={manualPlaceholder}
			aria-label={m.userIdInput()}
		/>

		<ScanSuggestions
			id="scanner-suggestions-{persistKey}"
			{suggestions}
			bind:highlighted
			onpick={submitCode}
		/>
	</div>

	<!-- Camera, with what the scan leads to beside it; on a phone the result comes before the history -->
	<div
		class="grid grid-cols-[minmax(0,1fr)] items-start gap-4 md:gap-6 {result && !collapsed
			? 'lg:grid-cols-2'
			: ''}"
	>
		<div class="min-w-0 lg:col-start-1" class:hidden={collapsed} data-tour="scanner.camera">
			<ScanViewfinder
				bind:videoElem
				{streaming}
				{starting}
				{scannedCode}
				{scanPromptText}
				canSwitchCamera={availableVideoDevices.length > 1}
				zoom={controls.zoom}
				onzoom={controls.zoomTo}
				torch={controls.torch}
				ontorch={controls.switchLight}
				onswitch={switchCamera}
				onstop={turnCameraOff}
				onstart={startVideo}
				page={readsPages}
				aim={readsPages
					? {
							hint: pageCamera.hint,
							marks: pageCamera.marks,
							flash: pageCamera.flash,
							waiting: pageCamera.waiting
						}
					: undefined}
				onfocus={(x, y) => void focusAt({ video: videoElem, x, y })}
				overlay={cameraOverlay}
			/>
		</div>
		{#if belowCamera}
			<div class="order-last min-w-0 lg:order-none lg:col-start-1" class:hidden={collapsed}>
				{@render belowCamera()}
			</div>
		{/if}
		{#if result}
			<div class="min-w-0 {collapsed ? '' : 'lg:col-start-2 lg:row-span-2 lg:row-start-1'}">
				{@render result()}
			</div>
		{/if}
	</div>
</div>
