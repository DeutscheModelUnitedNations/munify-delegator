<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/paraglide/messages';

	/**
	 * While `loading`, the `pending` placeholder in the content's shape (a spinner without one),
	 * the error once one occurred, and the content otherwise.
	 */
	interface Props {
		loading: boolean;
		error: string | undefined;
		children: Snippet;
		/** Skeleton blocks in the shape of the content, drawn while it loads */
		pending?: Snippet;
	}

	let { loading, error, children, pending }: Props = $props();
</script>

{#if loading && pending}
	<div role="status" aria-busy="true">
		<span class="sr-only">{m.a11yLoadingContent()}</span>
		<div aria-hidden="true">{@render pending()}</div>
	</div>
{:else if loading}
	<div class="flex justify-center p-8">
		<i aria-hidden="true" class="ph-duotone ph-spinner-gap animate-spin text-4xl"></i>
	</div>
{:else if error}
	<div class="alert alert-error">
		<i aria-hidden="true" class="ph-duotone ph-warning"></i>
		<span>{error}</span>
	</div>
{:else}
	{@render children()}
{/if}
