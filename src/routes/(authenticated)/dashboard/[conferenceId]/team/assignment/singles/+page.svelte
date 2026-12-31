<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import {
		CONVERT_CONTAINER,
		POOL_CONTAINER,
		boardState,
		roleContainer,
		singleDropAction
	} from '../boardState';
	import { seatedRoles } from '#lib/assignment/capacity';
	import { liveSnapshot } from '#lib/api/liveSnapshot';
	import { createPendingMoves } from '../pendingMoves.svelte';
	import { memoizeLast } from '#lib/helpers/memoizeLast';
	import { m } from '#lib/paraglide/messages';
	import type { DragDropState } from '@thisux/sveltednd';
	import { toast } from 'svelte-sonner';
	import {
		fetchAssignmentDraft,
		fetchAssignmentRoles,
		fetchSeatedApplications,
		fetchSinglePoolPage,
		type BoardSingleParticipant,
		seatedSnapshot
	} from '../board';
	import BusyOverlay from '../BusyOverlay.svelte';
	import { createPool, createPoolSearch, onPages } from '../poolPages.svelte';
	import { createSearchMatches, getBoardSearch } from '../boardSearch.svelte';
	import PoolList from '../PoolList.svelte';
	import PoolSection from '../PoolSection.svelte';
	import RoleCard from '../RoleCard.svelte';
	import { createRoleSpotlight } from '../spotlight.svelte';
	import { succeeded } from '../toastError';
	import ConvertZone from './ConvertZone.svelte';
	import SingleCard from './SingleCard.svelte';
	import VirtualList from 'svelte-virtual-list';
	import SchoolRuleWarnings from '../SchoolRuleWarnings.svelte';
	import type { PageProps } from './$types';
	import { untrack } from 'svelte';

	let { params }: PageProps = $props();

	// Read once: the assignment layout keys each tab by its pathname, so this instance never
	// changes conference. Read live, a re-run inside hydration's pending batch sees `params` as `{}`.
	const conferenceId = untrack(() => params.conferenceId);

	// Nothing here depends on the draft through a query: the draft brings the applications it
	// touches along, so a move arrives as one live update and asks for nothing afterwards.
	const [roles, draft, seated] = $derived(
		await Promise.all([
			fetchAssignmentRoles(conferenceId),
			fetchAssignmentDraft(conferenceId),
			fetchSeatedApplications(conferenceId)
		])
	);
	// Plain copies of the live results the board works over (see `liveSnapshot`).
	const roleSnapshot = {
		committees: liveSnapshot<(typeof roles.committees)[number]>(),
		nonStateActors: liveSnapshot<(typeof roles.nonStateActors)[number]>()
	};
	const seatedRoleList = $derived(
		seatedRoles({
			committees: roleSnapshot.committees(roles.committees),
			nonStateActors: roleSnapshot.nonStateActors(roles.nonStateActors)
		})
	);
	// Everyone who holds a role or whom the draft touches: the roles and their holders.
	const plain = seatedSnapshot();
	const seatedSet = $derived(plain(draft, seated));
	const units = $derived(seatedSet.units);
	const draftSingleRoles = $derived(seatedSet.draftSingleRoles);

	// The single participants without a role, a page at a time as the pool scrolls. Pages are
	// plain data, read once; what the draft or applying changes about them comes in live through
	// `seated`, which is listed last so it wins. Two searches narrow it down: the board's (under the
	// tabs, also narrowing the roles) and the pool's own.
	const boardSearch = getBoardSearch();
	const search = createPoolSearch();
	const poolSearched = $derived(!!boardSearch.term || !!search.term);
	const poolKey = $derived(`${conferenceId}|${boardSearch.term}|${search.term}`);
	const poolLoader = createPool<BoardSingleParticipant>(() => {
		const terms = { search: boardSearch.term, poolSearch: search.term };
		return {
			key: poolKey,
			fetchPage: (page) => fetchSinglePoolPage({ conferenceId, ...terms, page })
		};
	});
	const poolPages = $derived(poolLoader.pages);
	const poolLoading = $derived(poolLoader.loading);
	const morePages = $derived(poolLoader.more);

	const singleParticipants = $derived([
		...new Map(
			[...poolPages.flatMap((page) => page.rows), ...seatedSet.singleParticipants].map((s) => [
				s.id,
				s
			])
		).values()
	]);
	const reviews = $derived([...poolPages.flatMap((page) => page.reviews), ...seatedSet.reviews]);
	const board = memoizeLast(boardState);
	const view = $derived(
		board(
			{ delegations: seatedSet.delegations, singleParticipants, units, draftSingleRoles, reviews },
			seatedRoleList
		)
	);

	let dragging = $state(false);
	let busy = $state(false);
	/** The role under the pointer; every card that wishes for it stands out. */
	const spotlight = createRoleSpotlight();

	async function autoAssign() {
		busy = true;
		const mutation = Promise.resolve(
			client.mutate.autoAssignSingleParticipants({ __args: { conferenceId } })
		);
		if (await succeeded(mutation)) {
			toast.success(m.assignmentSinglesAutoAssigned({ count: await mutation }));
		}
		busy = false;
	}

	/** Where the board shows a single participant now: a role, the pool or the converted ones. */
	const placeOf = (singleParticipantId: string) => {
		const single = view.singles.find((entry) => entry.singleParticipantId === singleParticipantId);
		if (single) return single.roleId ?? POOL_CONTAINER;
		const converted = view.groups.some(
			(group) => group.singleParticipantId === singleParticipantId
		);
		return converted ? CONVERT_CONTAINER : 'gone';
	};
	const moves = createPendingMoves(placeOf);
	$effect(() => moves.settle());

	// What the board's search finds: among those holding a role (or touched by the draft), and on
	// the pool's pages.
	const seatedIds = $derived(seatedSet.singleParticipants.map((single) => single.id).toSorted());
	const searchMatches = createSearchMatches({
		query: () => ({
			conferenceId,
			term: boardSearch.term,
			delegationIds: [],
			singleParticipantIds: seatedIds
		}),
		pages: () => poolPages.map((page) => page.rows)
	});
	/** What the board's search finds, as far as the board has loaded it; undefined without one. */
	const matches = $derived(searchMatches.matches);
	const isMatch = (singleParticipantId: string) =>
		!matches || matches.singleParticipantIds.has(singleParticipantId);

	/** Whether a search's results for the pool are still on their way */
	const poolSearching = $derived(
		search.settling ||
			boardSearch.settling ||
			(!!boardSearch.term && !matches) ||
			(poolSearched && poolLoading)
	);
	/** Said where no role is shown */
	const noRolesText = $derived(matches ? m.assignmentSearchNoRoles() : m.assignmentNoCustomRoles());

	const singleById = $derived(new Map(singleParticipants.map((s) => [s.id, s])));
	const openSingles = $derived(view.singles.filter((single) => !single.roleId));
	const pool = $derived(
		!poolSearched
			? openSingles
			: // the pool's matches are what its pages hold; with the board's search alone, also those
				// the draft put back that it finds
				search.term || !matches
				? onPages({ groups: openSingles, pages: poolPages })
				: openSingles.filter((single) => isMatch(single.singleParticipantId))
	);
	/** The custom roles, those holding a match of the board's search while it searches. */
	const shownRoles = $derived(
		matches
			? roles.customRoles.filter((role) =>
					view.singles.some(
						(single) => single.roleId === role.id && isMatch(single.singleParticipantId)
					)
				)
			: roles.customRoles
	);

	const loadMore = () => poolLoader.loadMore();
	const converted = $derived(
		view.groups.flatMap((group) =>
			group.singleParticipantId && isMatch(group.singleParticipantId)
				? [
						{
							singleParticipantId: group.singleParticipantId,
							single: singleById.get(group.singleParticipantId)
						}
					]
				: []
		)
	);
	/** None of the applicant's wishes is the role they hold, as `SingleCard` flags it. */
	const isBadFit = ({
		singleParticipantId,
		roleId
	}: {
		singleParticipantId: string;
		roleId: string;
	}) => !singleById.get(singleParticipantId)?.appliedForRoles.some((role) => role.id === roleId);
	/** The holders of a role, those that did not wish for it first so misfits are seen at once. */
	const holdersOf = (roleId: string) =>
		view.singles
			.filter((single) => single.roleId === roleId)
			.toSorted(
				(a, b) =>
					Number(isBadFit({ singleParticipantId: b.singleParticipantId, roleId })) -
					Number(isBadFit({ singleParticipantId: a.singleParticipantId, roleId }))
			);

	function onDrop(dropState: DragDropState<{ id: string }>) {
		dragging = false;
		const singleParticipantId = dropState.draggedItem.id;
		const action = singleDropAction({
			source: dropState.sourceContainer,
			container: dropState.targetContainer
		});
		if (!action) return;
		void moves.track({
			key: singleParticipantId,
			change: () =>
				succeeded(
					action.type === 'convert'
						? client.mutate.convertSingleParticipant({ __args: { singleParticipantId } })
						: client.mutate.assignSingleParticipantRole({
								__args: { singleParticipantId, roleId: action.roleId }
							})
				)
		});
	}

	const revert = (singleParticipantId: string) =>
		moves.track({
			key: singleParticipantId,
			change: () =>
				succeeded(
					client.mutate.revertSingleParticipantConversion({ __args: { singleParticipantId } })
				)
		});
</script>

{#snippet singleCard(single: (typeof view.singles)[number], container: string, fluid = false)}
	<!-- A holder of a role the board's search found, but not found itself, steps back. -->
	<div class="contents" class:search-miss={!isMatch(single.singleParticipantId)}>
		{@render card(single, container, fluid)}
	</div>
{/snippet}

{#snippet card(single: (typeof view.singles)[number], container: string, fluid: boolean)}
	<SingleCard
		singleParticipantId={single.singleParticipantId}
		single={singleById.get(single.singleParticipantId)}
		review={view.reviewOf({ delegationId: null, singleParticipantId: single.singleParticipantId })}
		pending={single.pending}
		roleId={single.roleId}
		{container}
		onDragChange={(isDragging) => (dragging = isDragging)}
		{conferenceId}
		{fluid}
		busy={moves.has(single.singleParticipantId)}
		spotlightRoleId={spotlight.roleId}
	/>
{/snippet}

<div class="flex flex-col gap-4">
	<div
		class="alert alert-info alert-soft max-sm:alert-vertical"
		data-tour="team.assignmentSingles.auto-assign"
	>
		<i aria-hidden="true" class="ph-duotone ph-user-sound text-xl"></i>
		<p>{m.assignmentSinglesHint()}</p>
		<button
			class="btn btn-primary btn-sm"
			disabled={busy || (openSingles.length === 0 && !morePages)}
			onclick={autoAssign}
		>
			{#if busy}
				<span class="loading loading-spinner loading-xs"></span>
			{:else}
				<i aria-hidden="true" class="ph-duotone ph-magic-wand"></i>
			{/if}
			{m.assignmentAutoAssignSingles()}
		</button>
	</div>

	<div class="relative flex flex-col gap-4 xl:flex-row" aria-busy={busy}>
		{#if busy}
			<BusyOverlay size="lg" />
		{/if}
		<div
			class="flex flex-col gap-4 xl:sticky xl:top-20 xl:h-[max(28rem,calc(100dvh-24rem))] xl:w-96 xl:shrink-0 xl:self-start"
		>
			<PoolSection
				container={POOL_CONTAINER}
				count={pool.length}
				more={morePages}
				filtered={poolSearched}
				class="min-h-0 xl:flex-1"
				virtual
				search={{
					value: search.typed,
					searching: poolSearching,
					onInput: (value) => (search.typed = value),
					onClear: () => search.clear()
				}}
				{onDrop}
			>
				<PoolList items={pool} more={morePages} loading={poolLoading} onLoadMore={loadMore}>
					{#snippet row(single)}
						{@render singleCard(single, POOL_CONTAINER, true)}
					{/snippet}
				</PoolList>
			</PoolSection>
			<ConvertZone
				{converted}
				highlight={dragging}
				reverting={(singleParticipantId) => moves.has(singleParticipantId)}
				{onDrop}
				onRevert={revert}
			/>
			<SchoolRuleWarnings {conferenceId} plan={view} variant="board" />
		</div>

		<section
			class="grid grow grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] content-start items-start gap-3"
			aria-label={m.assignmentRoles()}
			data-tour="team.assignmentSingles.roles"
		>
			{#each shownRoles as role (role.id)}
				{@const holders = holdersOf(role.id)}
				<RoleCard
					container={roleContainer(role.id)}
					title={role.name ?? ''}
					icon={role.icon ?? undefined}
					seats={role.seatAmount ?? 0}
					taken={holders.length}
					highlight={dragging && holders.length < (role.seatAmount ?? 0)}
					{onDrop}
					onSpotlight={(on) => spotlight.set({ roleId: role.id, on })}
				>
					{#snippet children(listHeight)}
						<VirtualList items={holders} height={listHeight} let:item={single}>
							<div class="pb-2">
								{@render singleCard(single, roleContainer(role.id), true)}
							</div>
						</VirtualList>
					{/snippet}
				</RoleCard>
			{:else}
				<p class="text-base-content/60 w-full py-12 text-center">
					{noRolesText}
				</p>
			{/each}
		</section>
	</div>
</div>

<style>
	.search-miss > :global(*) {
		opacity: 0.4;
	}
</style>
