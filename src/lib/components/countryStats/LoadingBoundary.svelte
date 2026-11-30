<script lang="ts">
	import type { Snippet } from 'svelte';
	import { browser } from '$app/env';
	import LoadError from '#lib/components/LoadError.svelte';
	import { logger } from '#lib/logger';

	/**
	 * A part of the country information that loads on its own: grey blocks while it loads, a retry
	 * when it fails, so a slow source holds up nothing around it.
	 */
	interface Props {
		children: Snippet;
		/** What failed, for the log */
		what: string;
		/** How many grey blocks, and their classes */
		blocks?: number;
		blockClass?: string;
		gridClass?: string;
		/**
		 * Load in the browser only, the server sending the grey blocks: for data from outside
		 * services, which on a cache miss would hold up the whole page for seconds
		 */
		browserOnly?: boolean;
	}

	let {
		children,
		what,
		blocks = 1,
		blockClass = 'h-64',
		gridClass = 'flex flex-col gap-3',
		browserOnly = false
	}: Props = $props();
</script>

{#snippet blocksOf()}
	<div class={gridClass}>
		{#each Array.from({ length: blocks }, (_, i) => i) as i (i)}
			<div class="skeleton w-full {blockClass}"></div>
		{/each}
	</div>
{/snippet}

{#if browserOnly && !browser}
	{@render blocksOf()}
{:else}
	<svelte:boundary onerror={(error) => logger.warn(`Loading ${what} failed`, error)}>
		{@render children()}
		{#snippet pending()}
			{@render blocksOf()}
		{/snippet}
		{#snippet failed(_error, reset)}
			<LoadError onretry={reset} />
		{/snippet}
	</svelte:boundary>
{/if}
