<script lang="ts">
	import { m } from '#lib/paraglide/messages';

	/**
	 * The seat count of the roles the board shows: the group size (linked, the default) or a larger
	 * one, for putting smaller groups into larger roles.
	 */
	interface Props {
		/** The seat counts a group of `size` fits into; the first is `size` itself. */
		options: { seats: number; unfilledRoles: number }[];
		size: number;
		seats: number;
		/** The seat counts the board's search finds something in; undefined without a search. */
		hits?: ReadonlySet<number>;
		onSeats: (seats: number) => void;
	}

	let { options, size, seats, hits, onSeats }: Props = $props();
</script>

<fieldset class="fieldset shrink-0 p-0" data-tour="team.assignmentDelegations.seats">
	<legend class="fieldset-legend text-base-content/70 pt-0 text-xs tracking-wide uppercase">
		{m.assignmentRoleSeats()}
	</legend>
	<div role="tablist" class="join h-9">
		{#each options as option (option.seats)}
			{@const linked = option.seats === size}
			{@const miss = !!hits && !hits.has(option.seats)}
			<button
				role="tab"
				class="btn btn-sm join-item h-9 gap-1.5
					{option.seats === seats ? 'btn-primary' : 'bg-base-300 border-base-300'}
					{miss ? 'opacity-40' : ''}"
				aria-selected={option.seats === seats}
				title={miss
					? m.assignmentSearchNoHits()
					: linked
						? m.assignmentSeatsLikeGroup()
						: undefined}
				onclick={() => onSeats(option.seats)}
			>
				<i aria-hidden="true" class="ph-duotone ph-link-simple" class:hidden={!linked}></i>
				{option.seats}
				<span
					class="bg-warning size-2.5 shrink-0 rounded-full"
					class:hidden={option.unfilledRoles === 0}
					aria-hidden="true"
				></span>
			</button>
		{/each}
	</div>
</fieldset>
