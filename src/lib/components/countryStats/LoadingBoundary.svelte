<script lang="ts">
	import type { Snippet } from 'svelte';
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
	}

	let {
		children,
		what,
		blocks = 1,
		blockClass = 'h-64',
		gridClass = 'flex flex-col gap-3'
	}: Props = $props();
</script>

<svelte:boundary onerror={(error) => logger.warn(`Loading ${what} failed`, error)}>
	{@render children()}
	{#snippet pending()}
		<div class={gridClass}>
			{#each Array.from({ length: blocks }, (_, i) => i) as i (i)}
				<div class="skeleton w-full {blockClass}"></div>
			{/each}
		</div>
	{/snippet}
	{#snippet failed(_error, reset)}
		<LoadError onretry={reset} />
	{/snippet}
</svelte:boundary>
