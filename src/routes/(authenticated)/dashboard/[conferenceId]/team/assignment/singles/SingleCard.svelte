<script lang="ts">
	import PrioritizedMark from '../PrioritizedMark.svelte';
	import BusyOverlay from '../BusyOverlay.svelte';
	import DragGrip from '../DragGrip.svelte';
	import { cardBorder, wishesSpotlitRole, type BoardReviewRow } from '../boardState';
	import { SPOTLIT_CARD, SPOTLIT_WISH } from '../spotlight.svelte';
	import StarRating from '#lib/components/StarRating.svelte';
	import formatNames from '#lib/helpers/formatNames';
	import { m } from '#lib/paraglide/messages';
	import { draggable } from '@thisux/sveltednd';
	import type { BoardSingleParticipant } from '../board';
	import { sightingHref } from '#lib/helpers/sightingLink';
	import PreviousParticipations from '../sighting/PreviousParticipations.svelte';

	/** A single participant on the board, dragged by their id out of `container`. */
	interface Props {
		singleParticipantId: string;
		single: BoardSingleParticipant | undefined;
		review: BoardReviewRow | undefined;
		pending: boolean;
		container: string;
		/** The role the participant currently holds (pending included), if any. */
		roleId?: string | null;
		onDragChange: (dragging: boolean) => void;
		conferenceId: string;
		/** Fill the width of the container instead of the fixed card width. */
		fluid?: boolean;
		/** A change to the card is on its way: it shows a spinner and cannot be dragged. */
		busy?: boolean;
		/** The role under the pointer: the card stands out if it wishes for it. */
		spotlightRoleId?: string;
	}

	let {
		singleParticipantId,
		single,
		review,
		pending,
		container,
		roleId = null,
		onDragChange,
		conferenceId,
		fluid = false,
		busy = false,
		spotlightRoleId
	}: Props = $props();

	const sightingLink = $derived(sightingHref({ conferenceId, applicationId: singleParticipantId }));
	/** Every wish, the one matching the current assignment first. Wishes of a single are unranked. */
	const wishes = $derived(
		(single?.appliedForRoles ?? [])
			.map((role) => ({
				id: role.id,
				name: role.name,
				matches: role.id === roleId,
				prioritized: role.id === review?.prioritizedRoleId
			}))
			.toSorted((a, b) => Number(b.matches) - Number(a.matches))
	);
	/** Holds a role, but none of the wishes is it. */
	const unwished = $derived(roleId != null && !wishes.some((wish) => wish.matches));
	const spotlit = $derived(
		wishesSpotlitRole({ wishRoleIds: wishes.map((wish) => wish.id), spotlightRoleId })
	);
	const wishTone = $derived(
		wishes.map((wish) => {
			if (wish.id === spotlightRoleId) return SPOTLIT_WISH;
			if (wish.matches) return 'text-success font-semibold';
			return unwished ? 'text-warning' : 'text-base-content/60';
		})
	);
</script>

<div
	role="listitem"
	use:draggable={{ container, dragData: { id: singleParticipantId }, disabled: busy }}
	ondragstart={() => onDragChange(true)}
	ondragend={() => onDragChange(false)}
	aria-busy={busy}
	class="relative flex {spotlit ? SPOTLIT_CARD : 'bg-base-100'} {fluid
		? 'w-full'
		: 'w-44'} cursor-grab gap-1 rounded-box border p-2 text-xs shadow-sm pointer-coarse:touch-pan-y! {cardBorder(
		{ review, pending }
	)}"
>
	<div class="flex min-w-0 flex-1 flex-col gap-1">
		{#if single}
			<span class="truncate font-bold">
				{formatNames({ givenName: single.user.givenName, familyName: single.user.familyName })}
			</span>
		{/if}
		{#if single?.school?.name}
			<span class="text-base-content/60 truncate" title={single.school.name}
				>{single.school.name}</span
			>
		{/if}
		<div class="flex items-center gap-1">
			<StarRating rating={review?.evaluation ?? 0} size="xs" />
			<PreviousParticipations count={single?.user.conferenceParticipationsCount} />
			{#if review?.required}
				<i
					aria-hidden="true"
					class="ph-duotone ph-push-pin text-success"
					title={m.assignmentRequired()}
				></i>
			{/if}
			{#if review?.flagged}
				<i aria-hidden="true" class="ph-duotone ph-flag text-warning"></i>
			{/if}
		</div>
		{#if wishes.length > 0}
			<ul class="flex flex-col gap-0.5">
				{#each wishes as wish, index (wish.id)}
					<li class="flex items-center gap-1 {wishTone[index]}" title={wish.name}>
						{#if wish.matches}
							<i aria-hidden="true" class="ph-duotone ph-check-circle shrink-0"></i>
						{:else if unwished}
							<i aria-hidden="true" class="ph-duotone ph-warning text-warning shrink-0"></i>
						{/if}
						<span class="truncate">{wish.name}</span>
						<PrioritizedMark show={wish.prioritized} />
					</li>
				{/each}
			</ul>
		{/if}
	</div>
	<div class="flex shrink-0 flex-col items-center justify-between gap-0.5">
		<DragGrip />
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolved above, with the selection as query -->
		<a
			class="btn btn-ghost btn-xs btn-square shrink-0"
			href={sightingLink}
			draggable="false"
			aria-label={m.assignmentCardSighting()}
			title={m.assignmentCardSighting()}
		>
			<i aria-hidden="true" class="ph-duotone ph-arrow-left"></i>
		</a>
	</div>
	{#if busy}
		<BusyOverlay />
	{/if}
</div>
