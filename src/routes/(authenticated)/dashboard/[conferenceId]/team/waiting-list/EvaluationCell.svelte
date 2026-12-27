<script lang="ts">
	import StarRating from '#lib/components/StarRating.svelte';

	/** The stars the application got in the sighting; a dash without a rating. */
	interface Props {
		value: number | null;
	}

	let { value }: Props = $props();
</script>

{#if value !== null}
	<StarRating rating={value} size="sm" />
{:else}
	<span class="text-base-content/40">—</span>
{/if}
