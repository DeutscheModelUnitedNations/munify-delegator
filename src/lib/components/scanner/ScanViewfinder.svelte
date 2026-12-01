<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import { tappedPoint, type CameraZoom } from './camera';
	import ScanCameraButtons from './ScanCameraButtons.svelte';
	import ScanCameraOff from './ScanCameraOff.svelte';
	import ScanZoom from './ScanZoom.svelte';
	import ScanFrame from './ScanFrame.svelte';
	import type { PageAim } from './pageCamera.svelte';
	import { pageInPlace } from './pageCameraHints';
	import ScanStatus from './ScanStatus.svelte';
	import PageAimOverlay from './PageAimOverlay.svelte';
	import ScanAlert from './ScanAlert.svelte';

	interface Props {
		/** The element the camera stream is attached to */
		videoElem?: HTMLVideoElement;
		streaming: boolean;
		starting: boolean;
		/** The code being handled; scanning pauses while there is one */
		scannedCode: string | null;
		scanPromptText: string;
		canSwitchCamera: boolean;
		/** The camera's zoom, when it has one: a slider to zoom in on a code printed small. */
		zoom?: CameraZoom;
		onzoom?: (value: number) => void;
		/** Whether the camera's light is on, when it has one to switch. */
		torch?: boolean;
		ontorch?: (on: boolean) => void;
		onswitch: () => void;
		onstop: () => void;
		onstart: () => void;
		/** Frames a whole A4 page, upright, instead of a square for the code alone. */
		page?: boolean;
		/**
		 * While pages are read: what to tell the person, the page's marks in the picture, how it
		 * flashes, and what is wrong, with the way to go on.
		 */
		aim?: PageAim;
		/** While codes are read: how the picture flashes (`codeCamera`); pages flash by `aim`. */
		flash?: 'success' | 'problem';
		/** Focuses on a point of the picture (shares of its width and height), tapped on. */
		onfocus: (x: number, y: number) => void;
		/** Laid over the top left corner, under the zoom, whether the camera runs or not. */
		overlay?: Snippet;
		/** While the camera runs, takes the whole screen (a phone lying over the pages), `fillBar` above. */
		fill?: boolean;
		/** Over the picture while it takes the whole screen: what was read so far, the way out. */
		fillBar?: Snippet;
		/** On a phone, no taller than half the screen: room for the search and the result. */
		compact?: boolean;
	}

	let {
		videoElem = $bindable(),
		streaming,
		starting,
		scannedCode,
		scanPromptText,
		canSwitchCamera,
		zoom,
		onzoom,
		torch,
		ontorch,
		onswitch,
		onstop,
		onstart,
		page = false,
		aim,
		flash,
		onfocus,
		overlay,
		fill = false,
		fillBar,
		compact = false
	}: Props = $props();

	const filled = $derived(fill && streaming);
	const shownFlash = $derived(aim ? aim.flash : flash);

	/** Focuses where the picture was tapped; from the keyboard, on its middle. */
	function focusTapped(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
		const { x, y } = tappedPoint({
			box: event.currentTarget.getBoundingClientRect(),
			at: { x: event.clientX, y: event.clientY },
			byPointer: event.detail > 0
		});
		onfocus(x, y);
	}

	/** Width over height of the camera's picture, once it sends one; the box takes its shape. */
	let pictureAspect = $state<number>();
	function measure() {
		if (videoElem?.videoWidth && videoElem.videoHeight) {
			pictureAspect = videoElem.videoWidth / videoElem.videoHeight;
		}
	}
	const shaped = $derived(streaming && pictureAspect !== undefined);
	// As wide as there is room, no taller than `--scan-height`: on a phone, held over the paper, most
	// of the screen; beside the result on a computer half of it, which keeps a portrait camera small
	/** Taking the whole screen, a region of its own; otherwise no box at all around the picture. */
	const screen = $derived(
		filled
			? {
					class: 'fixed inset-0 z-[35] flex flex-col bg-black',
					role: 'region',
					'aria-label': m.cameraFullscreen()
				}
			: { class: 'contents' }
	);
	/** How tall the box may be (`--scan-height`), and how it looks before the camera sends a picture. */
	const boxHeight = $derived(
		filled
			? '[--scan-height:calc(100dvh-4rem)]'
			: compact
				? 'rounded-box [--scan-height:50dvh]'
				: 'rounded-box [--scan-height:78dvh] md:[--scan-height:50dvh]'
	);
	const boxClass = $derived(
		`${boxHeight} ${shaped ? 'bg-black' : 'bg-base-200 h-44 w-full md:aspect-video md:h-auto md:max-h-[40vh] md:min-h-52'}`
	);
	const boxStyle = $derived(
		shaped
			? `aspect-ratio: ${pictureAspect}; width: min(100%, var(--scan-height) * ${pictureAspect});`
			: ''
	);
</script>

<!-- taking the whole screen, the picture sits in the middle under the bar, as large as it fits -->
<div {...screen}>
	{#if filled && fillBar}
		<div class="shrink-0">{@render fillBar()}</div>
	{/if}
	<div class={filled ? 'relative flex min-h-0 flex-1 items-center justify-center' : 'contents'}>
		<div class="relative mx-auto overflow-hidden {boxClass}" style={boxStyle}>
			<video
				bind:this={videoElem}
				class="absolute inset-0 h-full w-full object-cover {streaming ? '' : 'invisible'}"
				autoplay
				muted
				playsinline
				onloadedmetadata={measure}
				onresize={measure}
			>
				<track kind="captions" src="" srclang="en" label="English" default />
			</video>

			{#if streaming}
				<button
					type="button"
					class="absolute inset-0 cursor-crosshair"
					aria-label={m.cameraTapToFocus()}
					onclick={focusTapped}
				></button>
				<ScanFrame {page} ready={aim ? pageInPlace(aim.hint) : false} />

				<ScanCameraButtons {canSwitchCamera} {torch} {ontorch} {onswitch} {onstop} />

				<ScanStatus hint={aim?.hint} {scannedCode} {scanPromptText} />

				{#if aim}
					<PageAimOverlay {aim} />
				{/if}
				{#if !filled}
					<ScanAlert flash={shownFlash} />
				{/if}
			{:else}
				<ScanCameraOff {starting} {onstart} {page} />
			{/if}

			<div class="absolute top-3 left-3 flex flex-col items-start gap-2">
				{#if streaming && zoom && onzoom}
					<ScanZoom {zoom} {onzoom} />
				{/if}
				{@render overlay?.()}
			</div>
		</div>
		<!-- taking the whole screen, the flash lies over all of it, otherwise over the picture: one either way -->
		{#if filled}
			<ScanAlert flash={shownFlash} />
		{/if}
	</div>
</div>
