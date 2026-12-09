<script lang="ts">
	import ToneIcon from './ToneIcon.svelte';

	/** Says that a section has nothing to show. */
	interface Props {
		/** Left out where the section's own icon already says what is missing */
		icon?: string;
		text: string;
	}

	let { icon, text }: Props = $props();
</script>

<!-- Without an icon, flush with the section's left edge like the content of the other sections -->
<p class="text-base-content/60 flex items-center gap-3 py-1.5 text-sm">
	{#if icon}<ToneIcon {icon} />{/if}
	{text}
</p>
