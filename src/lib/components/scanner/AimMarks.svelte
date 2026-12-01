<script lang="ts">
	import { fade } from 'svelte/transition';
	import type { ShownMark } from './pageCamera.svelte';

	interface Props {
		/** The page's corner marks as the camera sees them, as shares of the picture. */
		marks: ShownMark[];
	}

	let { marks }: Props = $props();
</script>

<!--
	a ring on each mark seen, a dashed one where a missing one should be; between two looks at the
	preview each glides to where it was seen next instead of jumping
-->
{#each marks as mark (mark.corner)}
	<span
		class="pointer-events-none absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 shadow-[0_0_0_1px_rgb(0_0_0/0.4)] transition-[left,top,border-color] duration-100 ease-out {mark.seen
			? 'border-success'
			: 'border-error border-dashed'}"
		style="left: {mark.at.x * 100}%; top: {mark.at.y * 100}%;"
		transition:fade={{ duration: 120 }}
	></span>
{/each}
