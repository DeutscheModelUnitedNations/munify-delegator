<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';

	/**
	 * The paper statistics once the papers are loaded; before that a placeholder in the shape of
	 * the statistics card (its title, the row of stats, the charts), then the error or the note that
	 * there are no papers.
	 */
	interface Props {
		loading: boolean;
		error: string | undefined;
		empty: boolean;
		children: Snippet;
	}

	let { loading, error, empty, children }: Props = $props();
</script>

{#if loading}
	<div
		class="card bg-base-200 border border-base-300 p-4 flex flex-col gap-4"
		aria-busy="true"
		data-testid="paper-stats-placeholder"
	>
		<span class="sr-only">{m.a11yLoadingPage()}</span>
		<div class="flex items-center gap-3" aria-hidden="true">
			<div class="skeleton size-6 rounded-full"></div>
			<div class="skeleton h-5 w-56"></div>
		</div>
		<div class="skeleton h-24 w-full" aria-hidden="true"></div>
		<div class="grid gap-4 md:grid-cols-2" aria-hidden="true">
			<div class="skeleton h-64 w-full"></div>
			<div class="skeleton h-64 w-full"></div>
		</div>
	</div>
{:else if error}
	<div class="alert alert-error">
		<i aria-hidden="true" class="ph-duotone ph-warning"></i>
		<span>{error}</span>
	</div>
{:else if empty}
	<div class="alert alert-info">
		<i aria-hidden="true" class="ph-duotone ph-info"></i>
		<span>{m.noPapersSubmittedYet()}</span>
	</div>
{:else}
	{@render children()}
{/if}
