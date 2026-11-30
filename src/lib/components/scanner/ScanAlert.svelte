<script lang="ts">
	/**
	 * Over the camera's picture, a moment long: green for a page photographed, red for one a person
	 * has to look at, which the list under the scanner then names.
	 */
	interface Props {
		flash?: 'success' | 'problem';
	}

	let { flash }: Props = $props();
</script>

{#if flash}
	<div
		class="pointer-events-none absolute inset-0 rounded-box border-8 {flash === 'success'
			? 'border-success bg-success/20'
			: 'border-error bg-error/20'}"
		aria-hidden="true"
	></div>
{/if}
