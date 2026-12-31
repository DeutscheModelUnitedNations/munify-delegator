<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		description: string;
		icon: string;
		children: Snippet;
		/** At the header's end, e.g. a switch for the whole section. */
		action?: Snippet;
		/** A `data-tour` anchor for a guided tour of the page. */
		tourAnchor?: string;
	}

	let { title, description, icon, children, action, tourAnchor }: Props = $props();
</script>

<section
	class="card bg-base-100 border-base-200 overflow-hidden border shadow-sm"
	data-tour={tourAnchor}
>
	<header
		class="bg-base-200/40 border-base-200 flex flex-wrap items-center gap-4 border-b sm:flex-nowrap px-4 py-4 sm:px-6 sm:py-5"
	>
		<div
			class="from-primary/25 to-primary/5 text-primary rounded-box flex size-12 shrink-0 items-center justify-center bg-gradient-to-br"
		>
			<i aria-hidden="true" class="{icon} text-xl"></i>
		</div>
		<div class="min-w-0 flex-1">
			<h3 class="text-lg leading-tight font-semibold">{title}</h3>
			<p class="text-base-content/60 mt-0.5 text-sm">{description}</p>
		</div>
		{#if action}
			<div class="ml-auto shrink-0">{@render action()}</div>
		{/if}
	</header>

	<div class="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
		{@render children()}
	</div>
</section>
