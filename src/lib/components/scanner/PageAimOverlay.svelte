<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import AimMarks from './AimMarks.svelte';
	import ScanAlert from './ScanAlert.svelte';
	import type { PageAim } from './pageCamera.svelte';

	/**
	 * Over the picture while pages are read: their marks, the flash, the photos still to read, and,
	 * while the browser keeps the page silent, that one tap lets it beep.
	 */
	interface Props {
		aim: PageAim;
	}

	let { aim }: Props = $props();
</script>

<AimMarks marks={aim.marks} />
<ScanAlert flash={aim.flash} />
<div class="pointer-events-none absolute top-14 right-3 flex flex-col items-end gap-2">
	{#if !aim.soundOn}
		<span
			class="bg-warning text-warning-content flex items-center gap-1.5 rounded-full px-3 py-1 text-sm"
		>
			<i aria-hidden="true" class="ph-duotone ph-speaker-slash"></i>
			{m.paperCameraSoundOff()}
		</span>
	{/if}
	{#if aim.waiting > 0}
		<span class="flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1 text-sm text-white">
			<i aria-hidden="true" class="ph-duotone ph-spinner animate-spin"></i>
			{m.paperCameraWaiting({ count: aim.waiting })}
		</span>
	{/if}
</div>
