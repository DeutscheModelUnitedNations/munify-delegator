<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import type { CameraZoom } from './camera';

	/** A slider over the picture that zooms in on a code printed small, where the camera can zoom. */
	interface Props {
		zoom: CameraZoom;
		onzoom: (value: number) => void;
	}

	let { zoom, onzoom }: Props = $props();
</script>

<label class="flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-white">
	<i aria-hidden="true" class="ph-duotone ph-magnifying-glass-plus"></i>
	<input
		type="range"
		class="range range-xs w-24 sm:w-32"
		min={zoom.min}
		max={zoom.max}
		step={zoom.step}
		value={zoom.value}
		aria-label={m.cameraZoom()}
		oninput={(event) => onzoom(event.currentTarget.valueAsNumber)}
	/>
</label>
