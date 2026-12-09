<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		children,
		tourAnchor,
		class: class_ = 'sm:tabs-lg mb-6'
	}: {
		children: Snippet;
		/** Where a guided tour points at the tabs (`data-tour`, see `#lib/docs/tours`) */
		tourAnchor?: string;
		/** Size and spacing; replaces the default (large from `sm`, `mb-6` below) */
		class?: string;
	} = $props();
</script>

<div
	role="tablist"
	class="tabs tabs-border max-w-full flex-nowrap overflow-x-auto {class_}"
	data-tour={tourAnchor}
>
	{@render children()}
</div>
