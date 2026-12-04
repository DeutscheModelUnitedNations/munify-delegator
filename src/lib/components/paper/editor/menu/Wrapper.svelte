<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet;
		/**
		 * Keeps the toolbar below the app header while its editor scrolls past (#641). It stops at
		 * the end of its parent, so the editor has to share that parent; no ancestor in between may
		 * scroll (`overflow: auto/hidden`).
		 */
		sticky?: boolean;
	}

	let { children, sticky = false }: Props = $props();
</script>

<ul
	class={[
		'menu menu-horizontal w-full flex-wrap bg-base-100 border-base-300 border-1 shadow-box rounded-box mb-4 gap-1',
		sticky && 'sticky top-[var(--header-height,0px)] z-20'
	]}
>
	{@render children()}
</ul>
