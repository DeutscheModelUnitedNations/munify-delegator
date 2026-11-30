<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/** In the viewfinder while the camera is off: the button that starts it, large for a stack of pages. */
	interface Props {
		starting: boolean;
		onstart: () => void;
		/** The camera reads whole pages: the button is the one thing to tap. */
		page: boolean;
	}

	let { starting, onstart, page }: Props = $props();
</script>

<div
	class="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center md:gap-4 md:p-4"
>
	<i
		aria-hidden="true"
		class="ph-duotone ph-video-camera-slash hidden text-base-content/40 md:block md:text-4xl"
	></i>
	<!-- On a phone the box is too low for the hint; the code field above says as much -->
	<p class="hidden text-sm text-base-content/70 md:block">{m.cameraOff()}</p>
	<button
		class="btn btn-primary {page ? 'btn-lg' : 'btn-sm md:btn-md'}"
		onclick={onstart}
		disabled={starting}
	>
		{#if starting}
			<span class="loading loading-sm loading-spinner"></span>
		{:else}
			<i aria-hidden="true" class="ph-duotone ph-video"></i>
		{/if}
		{m.startCamera()}
	</button>
</div>
