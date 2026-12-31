<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import SeatCountTabs from './SeatCountTabs.svelte';

	/** Which group size and role seat count the board shows, and the bulk actions for them. */
	interface Props {
		options: { size: number; openGroups: number; unfilledRoles: number }[];
		size: number;
		/** The seat counts a group of `size` fits into; the first is `size` itself. */
		seatOptions: { seats: number; unfilledRoles: number }[];
		seats: number;
		showDisqualified: boolean;
		busy: boolean;
		/** The bulk action under way, whose button shows a spinner. */
		running?: 'autoAssign' | 'reset';
		/** The group sizes the board's search finds something in; undefined without a search. */
		sizeHits?: ReadonlySet<number>;
		/** The same for the seat counts of the roles of `size`. */
		seatHits?: ReadonlySet<number>;
		canAutoAssign: boolean;
		onSize: (size: number) => void;
		onSeats: (seats: number) => void;
		onShowDisqualified: (show: boolean) => void;
		onAutoAssign: () => void;
		onReset: () => void;
	}

	let {
		options,
		size,
		seatOptions,
		seats,
		showDisqualified,
		busy,
		running,
		sizeHits,
		seatHits,
		canAutoAssign,
		onSize,
		onSeats,
		onShowDisqualified,
		onAutoAssign,
		onReset
	}: Props = $props();

	const descending = $derived(options.toReversed());

	/** Whether the board's search finds nothing in a size. */
	const missed = (option: number) => !!sizeHits && !sizeHits.has(option);

	/** The colour of a size: picked, all roles taken, or open; faded without a search hit. */
	function sizeTone(option: { size: number; unfilledRoles: number }) {
		const tone =
			option.size === size
				? 'bg-primary text-primary-content'
				: option.unfilledRoles === 0
					? 'bg-success/20 text-success hover:bg-success/30'
					: 'bg-base-300 text-base-content hover:bg-base-content/20';
		return missed(option.size) ? `${tone} opacity-40` : tone;
	}
</script>

{#snippet icon(action: 'autoAssign' | 'reset', name: string)}
	{#if running === action}
		<span class="loading loading-spinner loading-xs"></span>
	{:else}
		<i aria-hidden="true" class="ph-duotone {name}"></i>
	{/if}
{/snippet}

{#snippet todoBadge()}
	<span class="bg-warning size-2.5 shrink-0 rounded-full" aria-hidden="true"></span>
{/snippet}

<div class="flex flex-col gap-4">
	<div class="flex flex-wrap items-end gap-x-8 gap-y-4">
		<fieldset
			class="fieldset min-w-0 flex-1 basis-96 p-0"
			data-tour="team.assignmentDelegations.sizes"
		>
			<legend class="fieldset-legend text-base-content/70 pt-0 text-xs tracking-wide uppercase">
				{m.assignmentGroupSize()}
			</legend>
			<div role="tablist" class="flex h-9 items-stretch overflow-x-auto">
				{#each descending as option, i (option.size)}
					<button
						role="tab"
						class="step flex cursor-pointer items-center justify-center gap-1.5 text-sm font-semibold transition-colors
							{i === 0 ? 'step-first' : 'step-middle -ml-2'}
							{i === descending.length - 1 ? 'step-last' : ''}
							{sizeTone(option)}"
						aria-selected={option.size === size}
						title={missed(option.size) ? m.assignmentSearchNoHits() : undefined}
						onclick={() => onSize(option.size)}
					>
						{option.size}
						{#if option.unfilledRoles > 0}
							{@render todoBadge()}
						{/if}
					</button>
				{/each}
			</div>
		</fieldset>
		<SeatCountTabs options={seatOptions} {size} {seats} hits={seatHits} {onSeats} />
	</div>
	<div
		class="border-base-300 flex flex-wrap items-center gap-x-6 gap-y-3 border-t pt-4"
		data-tour="team.assignmentDelegations.actions"
	>
		<label class="flex cursor-pointer items-center gap-2 text-sm">
			<input
				type="checkbox"
				class="toggle toggle-sm toggle-primary"
				checked={showDisqualified}
				onchange={(e) => onShowDisqualified(e.currentTarget.checked)}
			/>
			{m.assignmentShowDisqualified()}
		</label>
		<div class="ml-auto flex flex-wrap items-center gap-2">
			<button class="btn btn-ghost btn-sm" disabled={busy} onclick={onReset}>
				{@render icon('reset', 'ph-arrow-counter-clockwise')}
				{m.assignmentResetSeats({ count: seats })}
			</button>
			<button
				class="btn btn-primary btn-sm"
				disabled={busy || !canAutoAssign}
				onclick={onAutoAssign}
			>
				{@render icon('autoAssign', 'ph-magic-wand')}
				{m.assignmentAutoAssign({ size })}
			</button>
		</div>
	</div>
</div>

<style>
	.step {
		--arrow: 0.75rem;
		flex: 1 1 0;
		min-width: 3.5rem;
		padding-inline: 1.25rem;
	}
	@media (width < 40rem) {
		.step {
			min-width: 3rem;
			padding-inline: 0.875rem;
		}
	}
	.step-first {
		clip-path: polygon(
			0 0,
			calc(100% - var(--arrow)) 0,
			100% 50%,
			calc(100% - var(--arrow)) 100%,
			0 100%
		);
		padding-inline-start: 0.75rem;
	}
	.step-middle {
		clip-path: polygon(
			0 0,
			calc(100% - var(--arrow)) 0,
			100% 50%,
			calc(100% - var(--arrow)) 100%,
			0 100%,
			var(--arrow) 50%
		);
	}
	.step-last {
		clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, var(--arrow) 50%);
	}
	.step-first.step-last {
		clip-path: none;
	}
</style>
