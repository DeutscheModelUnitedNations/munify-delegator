<script lang="ts">
	import { fade } from 'svelte/transition';

	/**
	 * Over the camera's picture, a moment long: green for a page photographed, red for one a person
	 * has to look at, which the list under the scanner then names. The box around clips its corners.
	 */
	interface Props {
		flash?: 'success' | 'problem';
	}

	let { flash }: Props = $props();
</script>

{#if flash}
	<div
		class="pointer-events-none absolute inset-0 border-4 {flash === 'success'
			? 'border-success bg-success/15'
			: 'border-error bg-error/15'}"
		aria-hidden="true"
		in:fade={{ duration: 80 }}
		out:fade={{ duration: 250 }}
	></div>
{/if}
