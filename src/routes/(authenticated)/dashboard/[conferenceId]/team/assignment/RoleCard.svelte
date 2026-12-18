<script lang="ts">
	import Flag from '#lib/components/Flag.svelte';
	import { m } from '#lib/paraglide/messages';
	import { droppable, type DragDropState } from '@thisux/sveltednd';
	import type { Snippet } from 'svelte';
	import { roleCardTone } from './boardState';

	/**
	 * A nation, non-state actor or custom role on the board: its seats, who holds them, and a drop
	 * zone for the groups dragged onto it.
	 */
	interface Props {
		container: string;
		title: string;
		subtitle?: string;
		alpha2Code?: string;
		icon?: string;
		seats: number;
		taken: number;
		/** Needs no more groups although seats are free: a whole delegation holds it. */
		done?: boolean;
		/** Highlights the role while something that fits is being dragged. */
		highlight?: boolean;
		/** Marks the role while dropping what is being dragged would swap it with the role's holders. */
		swappable?: boolean;
		/**
		 * Height of the list while seats are free. Once the role is full the free-seat box is gone and
		 * the list grows by its height, so the card keeps its size without an empty gap.
		 */
		listHeight?: string;
		onDrop: (state: DragDropState<{ id: string }>) => void;
		/**
		 * The pointer (or keyboard focus) came onto the role or left it: the board then picks out
		 * every card that wishes for it.
		 */
		onSpotlight?: (on: boolean) => void;
		children?: Snippet<[listHeight: string]>;
	}

	let {
		container,
		title,
		subtitle,
		alpha2Code,
		icon,
		seats,
		taken,
		done = false,
		highlight = false,
		swappable = false,
		listHeight = '20rem',
		onDrop,
		onSpotlight,
		children
	}: Props = $props();

	const free = $derived(seats - taken);
	// The free-seat box: two lines of padding and border (2.25rem) plus the gap above it.
	const height = $derived(free > 0 ? listHeight : `calc(${listHeight} + 2.75rem)`);
</script>

<div
	role="list"
	aria-label={title}
	use:droppable={{ container, callbacks: { onDrop } }}
	onpointerenter={() => onSpotlight?.(true)}
	onpointerleave={() => onSpotlight?.(false)}
	onfocusin={() => onSpotlight?.(true)}
	onfocusout={(event) => {
		// Focus moving on to a card inside the role keeps it lit.
		if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)))
			onSpotlight?.(false);
	}}
	class="flex w-full flex-col gap-2 rounded-box border p-2 transition-colors {roleCardTone({
		free,
		done,
		highlight,
		swappable
	})}"
>
	<div class="flex items-center gap-2">
		<Flag {alpha2Code} nsa={!alpha2Code} {icon} size="xs" />
		<div class="flex min-w-0 flex-col">
			<span class="truncate text-sm font-bold" {title}>{title}</span>
			{#if subtitle}
				<span class="text-base-content/60 truncate text-xs" title={subtitle}>{subtitle}</span>
			{/if}
		</div>
	</div>
	<div class="flex items-center justify-between text-xs">
		<span>{m.assignmentSeatsTaken({ taken, seats })}</span>
		{#if free < 0}
			<span class="badge badge-xs badge-error">{m.assignmentOverCapacity()}</span>
		{:else if swappable}
			<span class="badge badge-xs badge-primary">
				<i aria-hidden="true" class="ph-duotone ph-arrows-left-right"></i>
				{m.assignmentSwap()}
			</span>
		{/if}
	</div>
	{@render children?.(height)}
	{#if free > 0}
		<div
			class="border-base-content/30 text-base-content/50 rounded-field border-2 border-dashed py-2 text-center text-xs"
		>
			{m.assignmentFreeSeats({ count: free })}
		</div>
	{/if}
</div>
