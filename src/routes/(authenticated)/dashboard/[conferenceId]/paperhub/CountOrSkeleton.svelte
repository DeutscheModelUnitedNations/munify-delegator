<script lang="ts">
	import type { Snippet } from 'svelte';

	/** A count, or a skeleton of its size while it is not known yet. */
	interface Props {
		value: number | undefined;
		/** Size and shape of the skeleton */
		skeleton: string;
		/** How the known count shows; the bare number by default */
		children?: Snippet<[number]>;
	}

	let { value, skeleton, children }: Props = $props();
</script>

{#if value === undefined}
	<span class="skeleton inline-block align-middle {skeleton}" aria-hidden="true"></span>
{:else if children}
	{@render children(value)}
{:else}
	{value}
{/if}
