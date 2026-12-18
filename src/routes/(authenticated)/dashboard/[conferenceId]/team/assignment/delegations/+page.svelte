<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { client } from '#lib/api/rumbleClient/client';
	import {
		POOL_CONTAINER,
		boardState,
		describeRole,
		dropAction,
		freeSeats,
		hasRole,
		inPageOrder,
		pickSeats,
		pickSize,
		poolCountsBesidesDraft,
		poolGroups,
		roleContainer,
		rolesWithSeats,
		seatOptions,
		sizeOptions,
		swapMoves,
		wishStatus,
		type DropAction
	} from '../boardState';
	import { seatedRoles } from '#lib/assignment/capacity';
	import { createPendingMoves } from '../pendingMoves.svelte';
	import { liveSnapshot } from '#lib/api/liveSnapshot';
	import { memoizeLast } from '#lib/helpers/memoizeLast';
	import { targetKey, type AssignmentGroup } from '#lib/assignment/state';
	import { m } from '#lib/paraglide/messages';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import type { DragDropState } from '@thisux/sveltednd';
	import { toast } from 'svelte-sonner';
	import { assignGroup, assignGroups } from '../assignGroup';
	import {
		fetchAssignmentDraft,
		fetchAssignmentRoles,
		fetchDelegationPoolPage,
		fetchDelegationPoolSizes,
		fetchSeatedApplications,
		type BoardDelegation,
		seatedSnapshot
	} from '../board';
	import SchoolRuleWarnings from '../SchoolRuleWarnings.svelte';
	import { boardParams, withBoardParams } from '../boardParams';
	import BoardToolbar from '../BoardToolbar.svelte';
	import BusyOverlay from '../BusyOverlay.svelte';
	import GroupCard from '../GroupCard.svelte';
	import { createPool, createPoolSearch, onPages } from '../poolPages.svelte';
	import { createSearchMatches, getBoardSearch } from '../boardSearch.svelte';
	import {
		draftedSizes,
		groupMatches,
		searchHits,
		searchedPoolSizes,
		seatHits
	} from '../searchMatches';
	import PoolList from '../PoolList.svelte';
	import PoolSection from '../PoolSection.svelte';
	import RoleCard from '../RoleCard.svelte';
	import { createRoleSpotlight } from '../spotlight.svelte';
	import SplitModal from '../SplitModal.svelte';
	import { succeeded, toastError } from '../toastError';
	import type { PageProps } from './$types';

	let { params: routeParams }: PageProps = $props();

	// The size, the seat count and the filter are kept here and mirrored into the URL without a navigation. A
	// navigation (what `sveltekit-search-params` does) lands in a batch of its own while the pool
	// of the new size is still loading, and Svelte trips its "Batch has scheduled effects"
	// invariant on the overlap, leaving the board half updated. The URL is written on the next
	// task for the same reason: a shallow `goto` writes `page`, which must not happen while Svelte
	// is still committing the change it follows.
	const params = $state(boardParams(page.url.searchParams));
	$effect(() => {
		const next = { size: params.size, seats: params.seats, disqualified: params.disqualified };
		const timer = setTimeout(() => {
			// The browser's own URL: `page.url` does not follow shallow navigations.
			const url = withBoardParams({ url: new URL(location.href), params: next });
			if (url.search !== location.search)
				// eslint-disable-next-line svelte/no-navigation-without-resolve -- the current page's own URL, with other query parameters
				goto(url, { shallow: true, replace: true, state: page.state });
		});
		return () => clearTimeout(timer);
	});

	// Nothing here depends on the draft through a query: the draft brings the applications it
	// touches along, so a move arrives as one live update and asks for nothing afterwards.
	const [roles, draft, seated, poolCounts] = $derived(
		await Promise.all([
			fetchAssignmentRoles(routeParams.conferenceId),
			fetchAssignmentDraft(routeParams.conferenceId),
			fetchSeatedApplications(routeParams.conferenceId),
			fetchDelegationPoolSizes({
				conferenceId: routeParams.conferenceId,
				showDisqualified: !!params.disqualified
			})
		])
	);
	// Plain copies of the live results the board works over (see `liveSnapshot`): everything
	// below reads plain arrays, and `memoizeLast` hands back the last board when they are the same.
	const roleSnapshot = {
		committees: liveSnapshot<(typeof roles.committees)[number]>(),
		nonStateActors: liveSnapshot<(typeof roles.nonStateActors)[number]>()
	};
	const plainRoles = $derived({
		committees: roleSnapshot.committees(roles.committees),
		nonStateActors: roleSnapshot.nonStateActors(roles.nonStateActors)
	});
	// Everything that holds a role or that the draft touches: the roles, their groups and seats.
	const plain = seatedSnapshot();
	const seatedSet = $derived(plain(draft, seated));
	const units = $derived(seatedSet.units);
	const draftSingleRoles = $derived(seatedSet.draftSingleRoles);
	const seatedDelegations = $derived(seatedSet.delegations);
	const seatedSingles = $derived(seatedSet.singleParticipants);
	const seatedReviewRows = $derived(seatedSet.reviews);
	const seatedRows = $derived({
		delegations: seatedDelegations,
		singleParticipants: seatedSingles,
		units,
		draftSingleRoles,
		reviews: seatedReviewRows
	});
	const seatedBoard = memoizeLast(boardState);
	const fullBoard = memoizeLast(boardState);
	// The size tabs and the roles need nothing but the seated applications; the size then decides
	// which pool the backend is asked for.
	const seatedRoleList = $derived(
		seatedRoles({ committees: plainRoles.committees, nonStateActors: plainRoles.nonStateActors })
	);
	const seatedView = $derived(seatedBoard(seatedRows, seatedRoleList));
	// How many open groups of each size the pool holds: the backend's counts, less the delegations
	// the draft touches, which the seated board counts itself.
	const poolSizes = $derived(
		poolCountsBesidesDraft({
			counts: poolCounts,
			touched: units.flatMap((unit) => unit.sourceDelegation ?? []),
			disqualified: (id) =>
				!!seatedView.reviewOf({ delegationId: id, singleParticipantId: null })?.disqualified
		})
	);
	const options = $derived(sizeOptions({ view: seatedView, poolCounts: poolSizes }));
	const size = $derived(pickSize({ options, asked: params.size ?? 0 }));
	// Roles are shown by the same seat count as the group size, unless a larger one is picked: a
	// group of three can go to a nation of four, leaving a seat free.
	const seatChoices = $derived(seatOptions({ view: seatedView, size }));
	const seats = $derived(pickSeats({ options: seatChoices, size, asked: params.seats }));

	// The pool: filtered to this size and ordered (best rated first) by the backend, a page at a
	// time as it scrolls. Pages are plain data, read once; what the draft or applying changes about
	// their delegations comes in live through `seated`, which is listed last so it wins. Two searches
	// narrow it down: the board's (under the tabs, also narrowing the roles and the size tabs) and
	// the pool's own.
	const boardSearch = getBoardSearch();
	const search = createPoolSearch();
	/** Whether either search narrows the pool down */
	const poolSearched = $derived(!!boardSearch.term || !!search.term);
	const poolFilter = $derived({
		size,
		showDisqualified: !!params.disqualified,
		search: boardSearch.term,
		poolSearch: search.term
	});
	const poolKey = $derived(
		`${routeParams.conferenceId}|${poolFilter.size}|${poolFilter.showDisqualified}|${poolFilter.search}|${poolFilter.poolSearch}`
	);
	const poolLoader = createPool<BoardDelegation>(() => {
		const { conferenceId } = routeParams;
		const filter = poolFilter;
		return {
			key: poolKey,
			fetchPage: (page) => fetchDelegationPoolPage({ conferenceId, filter, page })
		};
	});
	const poolPages = $derived(poolLoader.pages);
	const poolLoading = $derived(poolLoader.loading);
	const morePages = $derived(poolLoader.more);
	const loadMore = () => poolLoader.loadMore();

	// The board as far as it is loaded: the seated applications and the pool's pages.
	const delegations = $derived([
		...new Map(
			[...poolPages.flatMap((page) => page.rows), ...seatedDelegations].map((d) => [d.id, d])
		).values()
	]);
	const reviews = $derived([...poolPages.flatMap((page) => page.reviews), ...seatedReviewRows]);
	const view = $derived(fullBoard({ ...seatedRows, delegations, reviews }, seatedRoleList));
	// Pages stay in the order they were loaded, so the list does not reshuffle while it scrolls.
	const openGroups = $derived(poolGroups({ view, size, showDisqualified: !!params.disqualified }));

	// What the board's search finds among the applications the roles hold (and the draft touches):
	// asked for again when the term or that set changes. Loaded imperatively like the pool, for
	// the same reason.
	const seatedIds = $derived({
		delegationIds: seatedDelegations.map((d) => d.id).toSorted(),
		singleParticipantIds: seatedSingles.map((s) => s.id).toSorted()
	});
	const searchMatches = createSearchMatches({
		query: () => ({ conferenceId: routeParams.conferenceId, term: boardSearch.term, ...seatedIds }),
		pages: () => poolPages.map((page) => page.rows)
	});
	/** What the board's search finds, as far as the board has loaded it; undefined without one. */
	const matches = $derived(searchMatches.matches);
	/** Whether the board's search is still finding out what it matches */
	const matching = $derived(!!boardSearch.term && !matches);
	const isMatch = (group: AssignmentGroup) => !matches || groupMatches({ group, matches });

	/** Whether a search's results for the pool are still on their way */
	const poolSearching = $derived(
		search.settling || boardSearch.settling || matching || (poolSearched && poolLoading)
	);
	/** Said where no role is shown */
	const noRolesText = $derived(matches ? m.assignmentSearchNoRoles() : m.assignmentNoRolesOfSize());

	const pool = $derived(
		inPageOrder({
			groups: !poolSearched
				? openGroups
				: // The pool's matches are what its pages hold; with the board's search alone, also the
					// groups the draft put back that it finds (the pool's own search does not reach those).
					search.term || !matches
					? onPages({ groups: openGroups, pages: poolPages })
					: openGroups.filter(isMatch),
			pages: poolPages.map((page) => page.rows)
		})
	);
	/** The backend's count plus the groups the draft put back without a role. */
	const openGroupCount = $derived(options.find((option) => option.size === size)?.openGroups ?? 0);
	const poolCount = $derived(poolSearched ? pool.length : openGroupCount);

	// The sizes whose pool a search finds delegations in: for the board's search, so the size tabs
	// without any step back; for both searches, so the pool's own search points at other sizes.
	// Loaded imperatively like the pool, for the same reason.
	let matchSizes = $state.raw<{ key: string; counts: ReadonlyMap<number, number> }>();
	let poolMatchSizes = $state.raw<{ key: string; sizes: number[] }>({ key: '', sizes: [] });
	const sizesKey = $derived(`${boardSearch.term}|${!!params.disqualified}`);
	const poolSizesKey = $derived(`${sizesKey}|${search.term}`);
	$effect(() => {
		const { conferenceId } = routeParams;
		const searchTerm = boardSearch.term;
		const showDisqualified = !!params.disqualified;
		const key = sizesKey;
		if (!searchTerm) return;
		fetchDelegationPoolSizes({ conferenceId, showDisqualified, searchTerm })
			.then((counts) => {
				if (sizesKey === key) matchSizes = { key, counts };
			})
			.catch(toastError);
	});
	$effect(() => {
		const { conferenceId } = routeParams;
		const searchTerm = boardSearch.term;
		const poolSearch = search.term;
		const showDisqualified = !!params.disqualified;
		const key = poolSizesKey;
		if (!poolSearch) return;
		fetchDelegationPoolSizes({ conferenceId, showDisqualified, searchTerm, poolSearch })
			.then((counts) => {
				if (poolSizesKey !== key) return;
				const sizes = [...counts].flatMap(([matchSize, count]) => (count > 0 ? [matchSize] : []));
				poolMatchSizes = { key, sizes };
			})
			.catch(toastError);
	});
	const otherMatchSizes = $derived(
		search.term && poolMatchSizes.key === poolSizesKey
			? poolMatchSizes.sizes.filter((matchSize) => matchSize !== size).toSorted((a, b) => b - a)
			: []
	);
	/** Where the board's search finds something; undefined without one (or until it knows). */
	const hits = $derived.by(() => {
		if (!matches || matchSizes?.key !== sizesKey) return undefined;
		return searchHits({
			view: seatedView,
			matches,
			poolSizes: searchedPoolSizes({
				counts: matchSizes.counts,
				drafted: draftedSizes({ units, matches })
			}),
			showDisqualified: !!params.disqualified
		});
	});
	const shownRoles = $derived(
		rolesWithSeats({ view: seatedView, seats })
			// the board's search leaves the roles holding a match
			.filter((role) => !matches || role.groups.some(isMatch))
			.map((role) => ({
				...role,
				...describeRole({
					target: role.target,
					roles: plainRoles,
					nationName: getFullTranslatedCountryNameFromISO3Code
				})
			}))
			.sort((a, b) => a.title.localeCompare(b.title))
	);

	let dragging = $state<AssignmentGroup | undefined>();
	/** The role under the pointer; every card that wishes for it stands out. */
	const spotlight = createRoleSpotlight();
	let splitting = $state<BoardDelegation | undefined>();
	/** The bulk action under way; it covers the board until it is done. */
	let running = $state<'autoAssign' | 'reset'>();
	const busy = $derived(running !== undefined);
	/** Where the board shows a group now; its key changes when the draft gains or drops its unit. */
	const placeOf = (key: string) => {
		const group = view.groups.find((candidate) => candidate.key === key);
		return group ? (targetKey(group.target) ?? POOL_CONTAINER) : 'gone';
	};
	const moves = createPendingMoves(placeOf);
	$effect(() => moves.settle());

	const delegationById = $derived(new Map(delegations.map((d) => [d.id, d])));
	const singleById = $derived(new Map(seatedSingles.map((s) => [s.id, s])));

	/** A delegation with a role it did not wish for; converted singles have no wishes to miss. */
	const isBadFit = (group: AssignmentGroup) => {
		const wish = wishStatus({
			wishes: delegationById.get(group.delegationId ?? '')?.appliedForRoles,
			target: group.target
		});
		return !!wish && wish.rank === undefined;
	};
	/** The groups of a role, misfits first so they are seen at once. */
	const sortedGroups = (groups: AssignmentGroup[]) =>
		groups.toSorted((a, b) => Number(isBadFit(b)) - Number(isBadFit(a)));

	function onDrop(dropState: DragDropState<{ id: string }>) {
		dragging = undefined;
		const action = dropAction({
			view,
			groupKey: dropState.draggedItem.id,
			source: dropState.sourceContainer,
			container: dropState.targetContainer
		});
		if (action) runDrop(action);
	}

	/** Plans what a drop asks for: one group's role, or a swap of several in one change. */
	function runDrop(action: DropAction) {
		if (action.type === 'full') return void toast.error(m.assignmentNotEnoughSeats());
		const planned = action.type === 'swap' ? action.moves : [action];
		const keys = planned.map((move) => move.group.key);
		// a card is still on its way somewhere: moving it again now would undo that
		if (keys.some((key) => moves.has(key))) return;
		void moves.trackAll({
			keys,
			change: () => (planned.length === 1 ? assignGroup(planned[0]) : assignGroups(planned))
		});
	}

	/** Whether dropping the dragged group on a full role would swap the two. */
	const canSwapWith = (role: (typeof shownRoles)[number]) =>
		!!dragging && !!swapMoves({ view, group: dragging, role });

	async function run({
		kind,
		action
	}: {
		kind: 'autoAssign' | 'reset';
		action: () => Promise<unknown>;
	}) {
		running = kind;
		await action().catch(toastError);
		running = undefined;
	}

	const autoAssign = () =>
		run({
			kind: 'autoAssign',
			action: async () => {
				const assigned = await client.mutate.autoAssignDelegations({
					__args: {
						conferenceId: routeParams.conferenceId,
						size,
						seats: seats === size ? undefined : seats
					}
				});
				toast.success(m.assignmentAutoAssigned({ count: assigned }));
			}
		});
	const resetSeats = () =>
		run({
			kind: 'reset',
			action: () =>
				Promise.resolve(
					client.mutate.resetAssignmentSize({
						__args: { conferenceId: routeParams.conferenceId, seats }
					})
				)
		});

	function openSplit(group: AssignmentGroup) {
		splitting = delegationById.get(group.delegationId ?? '');
	}

	function undoSplit(group: AssignmentGroup) {
		const delegationId = group.delegationId ?? '';
		return moves.track({
			key: group.key,
			change: () => succeeded(client.mutate.undoDelegationSplit({ __args: { delegationId } }))
		});
	}
</script>

{#snippet groupCard(group: AssignmentGroup, container: string, fluid = false)}
	<!-- A group in a role the board's search found, but not found itself, steps back. -->
	<div class="contents" class:search-miss={!isMatch(group)}>
		{@render card(group, container, fluid)}
	</div>
{/snippet}

{#snippet card(group: AssignmentGroup, container: string, fluid: boolean)}
	<GroupCard
		{group}
		delegation={delegationById.get(group.delegationId ?? '')}
		single={singleById.get(group.singleParticipantId ?? '')}
		review={view.reviewOf(group)}
		{container}
		{fluid}
		busy={moves.has(group.key)}
		spotlightRoleId={spotlight.roleId}
		conferenceId={routeParams.conferenceId}
		onDragChange={(isDragging) => (dragging = isDragging ? group : undefined)}
		onSplit={() => openSplit(group)}
		onUndoSplit={() => undoSplit(group)}
	/>
{/snippet}

<div class="flex flex-col gap-4">
	{#if view.incompleteSplits.length > 0}
		<div class="alert alert-warning alert-soft">
			<i aria-hidden="true" class="ph-duotone ph-warning text-xl"></i>
			{m.assignmentIncompleteSplitsHint({ count: view.incompleteSplits.length })}
		</div>
	{/if}

	<BoardToolbar
		{options}
		{size}
		seatOptions={seatChoices}
		{seats}
		showDisqualified={!!params.disqualified}
		{busy}
		{running}
		sizeHits={hits?.sizes}
		seatHits={hits ? seatHits({ hits, size }) : undefined}
		canAutoAssign={openGroupCount > 0}
		onSize={(next) => {
			params.size = next;
			params.seats = 0;
		}}
		onSeats={(next) => (params.seats = next === size ? 0 : next)}
		onShowDisqualified={(show) => (params.disqualified = show)}
		onAutoAssign={autoAssign}
		onReset={resetSeats}
	/>

	<div class="relative flex flex-col gap-4 xl:flex-row" aria-busy={busy}>
		{#if busy}
			<BusyOverlay size="lg" />
		{/if}
		<div
			class="flex flex-col gap-4 xl:sticky xl:top-20 xl:h-[max(28rem,calc(100dvh-24rem))] xl:w-96 xl:shrink-0 xl:self-start"
		>
			<PoolSection
				container={POOL_CONTAINER}
				count={poolCount}
				hint={m.assignmentPoolHint({ size })}
				highlight={hasRole(dragging)}
				class="min-h-0 xl:flex-1"
				virtual
				more={poolSearched && morePages}
				filtered={poolSearched}
				search={{
					value: search.typed,
					searching: poolSearching,
					onInput: (value) => (search.typed = value),
					onClear: () => search.clear()
				}}
				searchHint={otherMatchSizes.length
					? m.assignmentPoolMatchesElsewhere({ sizes: otherMatchSizes.join(', ') })
					: undefined}
				{onDrop}
			>
				<PoolList items={pool} more={morePages} loading={poolLoading} onLoadMore={loadMore}>
					{#snippet row(group)}
						{@render groupCard(group, POOL_CONTAINER, true)}
					{/snippet}
				</PoolList>
			</PoolSection>
			<SchoolRuleWarnings conferenceId={routeParams.conferenceId} plan={view} variant="board" />
		</div>

		<section
			class="grid grow grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] content-start items-start gap-3"
			aria-label={m.assignmentRoles()}
			data-tour="team.assignmentDelegations.roles"
		>
			{#if seats > size}
				<div class="alert alert-info alert-soft col-span-full text-sm">
					<i aria-hidden="true" class="ph-duotone ph-info text-xl"></i>
					{m.assignmentLargerRolesHint({ size, seats, free: seats - size })}
				</div>
			{/if}
			{#each shownRoles as role (role.key)}
				<RoleCard
					container={roleContainer(role.key)}
					title={role.title}
					subtitle={role.subtitle}
					alpha2Code={role.alpha2Code}
					icon={role.icon}
					seats={role.seats}
					taken={role.taken}
					done={role.done}
					highlight={freeSeats({ view, role }) >= (dragging?.size ?? Infinity)}
					swappable={canSwapWith(role)}
					{onDrop}
					onSpotlight={(on) => spotlight.set({ roleId: role.key, on })}
				>
					{#each sortedGroups(role.groups) as group (group.key)}
						{@render groupCard(group, roleContainer(role.key), true)}
					{/each}
				</RoleCard>
			{:else}
				<p class="text-base-content/60 w-full py-12 text-center">
					{noRolesText}
				</p>
			{/each}
		</section>
	</div>
</div>

{#if splitting}
	<SplitModal delegation={splitting} onClose={() => (splitting = undefined)} />
{/if}

<style>
	.search-miss > :global(*) {
		opacity: 0.4;
	}
</style>
