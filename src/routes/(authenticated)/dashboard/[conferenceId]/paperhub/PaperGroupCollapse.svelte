<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		expanded: boolean;
		onToggle: () => void;
		/** A committee is an outer group, an agenda item a group nested inside it. */
		level: 'committee' | 'agendaItem';
		/** Background tint on hover, e.g. `hover:bg-primary/5`. */
		hoverClass?: string;
		/**
		 * Controls before the header, outside the toggle button: a button may not hold another
		 * (the browser would split the server's markup, and hydration would fail).
		 */
		leading?: Snippet;
		/** Left side of the header, after the chevron. */
		header: Snippet;
		/** Right side of the header: counts, badges. */
		aside?: Snippet;
		/** Shown while expanded. */
		children: Snippet;
	}

	let {
		expanded,
		onToggle,
		level,
		hoverClass = level === 'committee' ? 'hover:bg-primary/5' : 'hover:bg-secondary/5',
		leading,
		header,
		aside,
		children
	}: Props = $props();

	const isCommittee = $derived(level === 'committee');
</script>

<div
	class="collapse {expanded ? 'collapse-open' : ''} {isCommittee
		? 'bg-base-200'
		: 'border-t border-base-300 rounded-none'}"
>
	<div class="flex items-center transition-colors {hoverClass} {isCommittee ? 'rounded-box' : ''}">
		{#if leading}
			<div class="shrink-0 pl-4">{@render leading()}</div>
		{/if}
		<button
			type="button"
			class="flex min-w-0 flex-1 items-center justify-between gap-x-3 gap-y-2 max-sm:flex-wrap text-left {isCommittee
				? 'p-4'
				: 'px-4 py-3'} {leading ? 'pl-2' : ''}"
			aria-expanded={expanded}
			onclick={onToggle}
		>
			<span class="flex min-w-0 items-center {isCommittee ? 'gap-3' : 'gap-2'}">
				<i
					aria-hidden="true"
					class="ph-duotone ph-caret-right text-base-content/50 text-sm transition-transform duration-200 {expanded
						? 'rotate-90'
						: ''}"
				></i>
				{@render header()}
			</span>
			{@render aside?.()}
		</button>
	</div>

	<div class="collapse-content px-0 pb-0">
		{@render children()}
	</div>
</div>
