<script lang="ts">
	import { fade } from 'svelte/transition';
	import type { ShownMark } from './pageCamera.svelte';

	interface Props {
		/** The page's corner marks as the camera sees them, as shares of the picture. */
		marks: ShownMark[];
	}

	let { marks }: Props = $props();

	/** Gliding no shorter or longer than this, in milliseconds, whatever the device's pace. */
	const GLIDE_MIN = 60;
	const GLIDE_MAX = 300;

	/**
	 * How long a mark glides to where it was seen next: about as long as the preview takes to be
	 * looked at again, so it is still moving when the next place comes and never stands and jumps. A
	 * phone looks several times slower than a desktop, so the pace is measured, not assumed.
	 */
	let glide = $state(100);
	let lastSeen: number | undefined;

	$effect.pre(() => {
		void marks;
		const now = performance.now();
		if (lastSeen !== undefined) {
			const gap = Math.min(GLIDE_MAX, Math.max(GLIDE_MIN, now - lastSeen));
			glide = Math.round(glide * 0.7 + gap * 0.3);
		}
		lastSeen = now;
	});
</script>

<!--
	a ring on each mark seen, a dashed one where a missing one should be; between two looks at the
	preview each glides to where it was seen next instead of jumping
-->
{#each marks as mark (mark.corner)}
	<span
		class="pointer-events-none absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 shadow-[0_0_0_1px_rgb(0_0_0/0.4)] transition-[left,top,border-color] ease-linear will-change-[left,top] {mark.seen
			? 'border-success'
			: 'border-error border-dashed'}"
		style="left: {mark.at.x * 100}%; top: {mark.at.y * 100}%; transition-duration: {glide}ms;"
		transition:fade={{ duration: 120 }}
	></span>
{/each}
