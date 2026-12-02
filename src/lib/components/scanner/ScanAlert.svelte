<script lang="ts">
	import { backOut } from 'svelte/easing';
	import { fade, scale } from 'svelte/transition';

	/**
	 * Over the camera's picture, a moment long: a checkmark in the middle for a page photographed, a
	 * red frame for one a person has to look at, which the list under the scanner then names. The
	 * box around clips its corners.
	 */
	interface Props {
		flash?: 'success' | 'problem';
	}

	let { flash }: Props = $props();
</script>

{#if flash === 'success'}
	<div
		class="pointer-events-none absolute inset-0 flex items-center justify-center"
		aria-hidden="true"
		out:fade={{ duration: 200 }}
	>
		<div
			class="flex size-24 items-center justify-center rounded-full bg-success text-success-content shadow-lg"
			in:scale={{ duration: 220, start: 0.5, easing: backOut }}
		>
			<svg viewBox="0 0 24 24" class="size-14" fill="none" stroke="currentColor">
				<path class="check" d="M5 12.5l4.5 4.5L19 7.5" stroke-width="2.5" pathLength="1" />
			</svg>
		</div>
	</div>
{:else if flash === 'problem'}
	<div
		class="pointer-events-none absolute inset-0 border-4 border-error bg-error/15"
		aria-hidden="true"
		in:fade={{ duration: 80 }}
		out:fade={{ duration: 250 }}
	></div>
{/if}

<style>
	.check {
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: draw-check 260ms 120ms ease-out forwards;
	}

	@keyframes draw-check {
		to {
			stroke-dashoffset: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.check {
			animation: none;
			stroke-dashoffset: 0;
		}
	}
</style>
