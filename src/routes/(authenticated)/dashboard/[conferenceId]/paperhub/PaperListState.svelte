<script lang="ts">
	import type { Snippet } from 'svelte';

	/** A paper list, or why there is none: its papers failed to load, or there are none to list. */
	interface Props {
		error?: string | null;
		/** Known to have nothing to list (never while loading) */
		empty: boolean;
		emptyMessage: string;
		children: Snippet;
	}

	let { error, empty, emptyMessage, children }: Props = $props();
</script>

{#if error}
	<div class="alert alert-error">
		<i aria-hidden="true" class="ph-duotone ph-warning"></i>
		<span>{error}</span>
	</div>
{:else if empty}
	<div class="alert alert-info">
		<i aria-hidden="true" class="ph-duotone ph-info"></i>
		<span>{emptyMessage}</span>
	</div>
{:else}
	{@render children()}
{/if}
