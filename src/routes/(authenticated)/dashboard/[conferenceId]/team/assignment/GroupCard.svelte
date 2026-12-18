<script lang="ts">
	import PrioritizedMark from './PrioritizedMark.svelte';
	import BusyOverlay from './BusyOverlay.svelte';
	import { delegationSchoolsLabel } from '#lib/helpers/delegationSchools';
	import {
		canSplit,
		cardBorder,
		wishList,
		wishStatus,
		wishesSpotlitRole,
		type BoardReviewRow
	} from './boardState';
	import type { AssignmentGroup } from '#lib/assignment/state';
	import StarRating from '#lib/components/StarRating.svelte';
	import formatNames from '#lib/helpers/formatNames';
	import { m } from '#lib/paraglide/messages';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import { draggable } from '@thisux/sveltednd';
	import type { BoardDelegation, BoardSingleParticipant } from './board';
	import GroupActions from './GroupActions.svelte';
	import DragGrip from './DragGrip.svelte';
	import GroupBadges from './GroupBadges.svelte';
	import { sightingHref } from '#lib/helpers/sightingLink';
	import PreviousParticipations from './sighting/PreviousParticipations.svelte';
	import { SPOTLIT_CARD, SPOTLIT_WISH } from './spotlight.svelte';

	/**
	 * One group on the board: a delegation, a part of a split one, or a single participant turned
	 * into a delegation. Dragged by its key out of `container`.
	 */
	interface Props {
		group: AssignmentGroup;
		delegation: BoardDelegation | undefined;
		single: BoardSingleParticipant | undefined;
		review: BoardReviewRow | undefined;
		container: string;
		conferenceId: string;
		onDragChange?: (dragging: boolean) => void;
		onSplit?: () => void;
		onUndoSplit?: () => void;
		/** Fill the width of the container instead of the fixed card width. */
		fluid?: boolean;
		/** A change to the card is on its way: it shows a spinner and cannot be dragged. */
		busy?: boolean;
		/** The role under the pointer: the card stands out if it wishes for it. */
		spotlightRoleId?: string;
	}

	let {
		group,
		delegation,
		single,
		review,
		container,
		conferenceId,
		onDragChange,
		onSplit,
		onUndoSplit,
		fluid = false,
		busy = false,
		spotlightRoleId
	}: Props = $props();

	/** The people in the group, the head delegate first. */
	const people = $derived(
		single
			? [single.user]
			: (delegation?.members ?? [])
					.filter((member) => group.memberIds.includes(member.id))
					.toSorted((a, b) => Number(b.isHeadDelegate) - Number(a.isHeadDelegate))
					.map((member) => member.user)
	);
	/** The conferences the group's people took part in, added up; unknown when none may be read. */
	const participations = $derived.by(() => {
		const counts = people
			.map((user) => user.conferenceParticipationsCount)
			.filter((count): count is number => typeof count === 'number');
		return counts.length > 0 ? counts.reduce((sum, count) => sum + count, 0) : undefined;
	});
	const names = $derived(
		people
			.map((user) => formatNames({ givenName: user.givenName, familyName: user.familyName }))
			.join(', ')
	);
	// Only a delegation has wishes to compare its role with.
	const wish = $derived(wishStatus({ wishes: delegation?.appliedForRoles, target: group.target }));
	/** The buttons that apply to this group. */
	const actions = $derived({
		onSplit: canSplit(group) ? onSplit : undefined,
		onUndoSplit: group.part ? onUndoSplit : undefined
	});
	/** Every wish in the delegation's order; the one matching the current role is marked. */
	const wishes = $derived(
		wishList({
			wishes: delegation?.appliedForRoles,
			target: group.target,
			nationName: getFullTranslatedCountryNameFromISO3Code,
			prioritizedRoleId: review?.prioritizedRoleId
		})
	);
	/** Holds a role, but none of the wishes is it. */
	const unwished = $derived(wish !== undefined && wish.rank === undefined);
	const spotlit = $derived(
		wishesSpotlitRole({ wishRoleIds: wishes.map((item) => item.key), spotlightRoleId })
	);
	const wishTone = ({ key, matches }: { key: string; matches: boolean }) => {
		if (key === spotlightRoleId) return SPOTLIT_WISH;
		if (matches) return 'text-success font-semibold';
		return unwished ? 'text-warning' : 'text-base-content/60';
	};
	/** Under the names: the school, or for a delegation its members' schools. */
	const subtitle = $derived(
		single ? single.school?.name : delegation && delegationSchoolsLabel(delegation.members)
	);
	const applicationId = $derived(group.singleParticipantId ?? group.delegationId);
	const sightingLink = $derived(
		applicationId ? sightingHref({ conferenceId, applicationId }) : undefined
	);
</script>

<div
	role="listitem"
	use:draggable={{ container, dragData: { id: group.key }, disabled: busy }}
	ondragstart={() => onDragChange?.(true)}
	ondragend={() => onDragChange?.(false)}
	aria-busy={busy}
	class="relative flex {spotlit ? SPOTLIT_CARD : 'bg-base-100'} {fluid
		? 'w-full'
		: 'w-44'} cursor-grab flex-col gap-1.5 rounded-box border p-2 text-xs shadow-sm pointer-coarse:touch-pan-y! {cardBorder(
		{ review, pending: group.pending }
	)}"
	title={names}
>
	<div class="flex items-baseline gap-1.5">
		<span class="text-base-content/60 shrink-0" title={m.assignmentGroupSize()}>
			<i aria-hidden="true" class="ph-duotone ph-users"></i>
			{group.size}
		</span>
		<span class="truncate font-bold">{names}</span>
		<span class="ml-auto self-center"><DragGrip /></span>
	</div>
	{#if subtitle}
		<span class="text-base-content/60 truncate" title={subtitle}>{subtitle}</span>
	{/if}
	<div class="flex items-center gap-1">
		<StarRating rating={review?.evaluation ?? 0} size="xs" />
		<PreviousParticipations count={participations} />
		<GroupBadges {group} {review} />
	</div>
	{#if wishes.length > 0}
		<ul class="flex flex-col gap-0.5">
			{#each wishes as item (item.key)}
				<li class="flex items-center gap-1 {wishTone(item)}" title={item.name}>
					<span class="w-3 shrink-0 text-right tabular-nums opacity-70">{item.rank}.</span>
					{#if item.matches}
						<i aria-hidden="true" class="ph-duotone ph-check-circle shrink-0"></i>
					{:else if unwished}
						<i aria-hidden="true" class="ph-duotone ph-warning text-warning shrink-0"></i>
					{/if}
					<span class="truncate">{item.name}</span>
					<PrioritizedMark show={item.prioritized} />
				</li>
			{/each}
		</ul>
	{/if}
	<div class="flex items-center gap-0.5">
		{#if sightingLink}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above -->
			<a
				class="btn btn-ghost btn-xs btn-square"
				href={sightingLink}
				draggable="false"
				aria-label={m.assignmentCardSighting()}
				title={m.assignmentCardSighting()}
			>
				<i aria-hidden="true" class="ph-duotone ph-arrow-left"></i>
			</a>
		{/if}
		<GroupActions {...actions} />
	</div>
	{#if busy}
		<BusyOverlay />
	{/if}
</div>
