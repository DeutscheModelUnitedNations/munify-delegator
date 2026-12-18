import type { SeatedRole } from '#lib/assignment/capacity';
import {
	assignmentGroups,
	occupancy,
	singleRoles,
	targetKey,
	type AssignmentGroup,
	type DraftUnit,
	type LiveDelegation,
	type LiveSingleParticipant,
	type Target
} from '#lib/assignment/state';

/**
 * What the assignment board shows, worked out from the rows its live queries return. Pure, so the
 * decisions behind the board (which groups are open, where a drop goes, which mutation plans a
 * role) are tested here rather than in the components.
 */

type Nullable<T> = T | null | undefined;

export interface BoardReviewRow {
	delegationId?: Nullable<string>;
	singleParticipantId?: Nullable<string>;
	evaluation?: Nullable<number>;
	flagged: boolean;
	disqualified: boolean;
	/** Has to end up with a seat (`assignmentReview.required`). */
	required?: boolean;
	/** The wish the automatic distribution treats as the first. */
	prioritizedRoleId?: Nullable<string>;
	note?: Nullable<string>;
}

export interface BoardRows {
	delegations: readonly {
		id: string;
		assignedRoleId?: Nullable<string>;
		members: readonly { id: string; isHeadDelegate: boolean }[];
	}[];
	singleParticipants: readonly { id: string; assignedRoleId?: Nullable<string> }[];
	units: readonly {
		id: string;
		sourceDelegationId?: Nullable<string>;
		sourceSingleParticipantId?: Nullable<string>;
		roleId?: Nullable<string>;
		members: readonly { delegationMemberId: string }[];
	}[];
	draftSingleRoles: readonly { singleParticipantId: string; roleId?: Nullable<string> }[];
	reviews: readonly BoardReviewRow[];
}

export interface BoardRoles {
	committees: readonly {
		abbreviation: string;
		numOfSeatsPerDelegation: number;
		/** The nation roles the committee seats. */
		roles: readonly { id: string; nation?: Nullable<{ alpha2Code: string; alpha3Code: string }> }[];
	}[];
	nonStateActors: readonly {
		id: string;
		name?: Nullable<string>;
		abbreviation?: Nullable<string>;
		icon?: Nullable<string>;
		seatAmount?: Nullable<number>;
	}[];
}

const orNull = <T>(value: Nullable<T>) => value ?? null;

function liveDelegation(delegation: BoardRows['delegations'][number]): LiveDelegation {
	return {
		id: delegation.id,
		roleId: orNull(delegation.assignedRoleId),
		members: delegation.members.map(({ id, isHeadDelegate }) => ({ id, isHeadDelegate }))
	};
}

function draftUnit(unit: BoardRows['units'][number]): DraftUnit {
	return {
		id: unit.id,
		sourceDelegationId: orNull(unit.sourceDelegationId),
		sourceSingleParticipantId: orNull(unit.sourceSingleParticipantId),
		roleId: orNull(unit.roleId),
		memberIds: unit.members.map((member) => member.delegationMemberId)
	};
}

/** The live rows in the plain shapes the pure assignment logic takes. */
function liveState(rows: Omit<BoardRows, 'reviews'>) {
	const singleParticipants: LiveSingleParticipant[] = rows.singleParticipants.map((single) => ({
		id: single.id,
		roleId: orNull(single.assignedRoleId)
	}));
	const draftSingleRoles = rows.draftSingleRoles.map((entry) => ({
		singleParticipantId: entry.singleParticipantId,
		roleId: orNull(entry.roleId)
	}));
	return {
		delegations: rows.delegations.map(liveDelegation),
		singleParticipants,
		units: rows.units.map(draftUnit),
		draftSingleRoles
	};
}

/** The roles a whole delegation is planned onto: those count as done even with seats left. */
function rolesHoldingWholeDelegation(groups: readonly AssignmentGroup[]) {
	return new Set(
		groups.flatMap((group) => {
			const key = targetKey(group.target);
			return key && group.whole && !group.part && !group.singleParticipantId ? [key] : [];
		})
	);
}

/** Delegation or single participant: the application a review or a group belongs to. */
const applicationKey = (row: {
	delegationId?: Nullable<string>;
	singleParticipantId?: Nullable<string>;
}) => row.delegationId ?? row.singleParticipantId ?? '';

/** The review of the application a group or single participant comes from. */
function reviewLookup<R extends BoardReviewRow>(reviews: readonly R[]) {
	const byApplication = new Map(reviews.map((review) => [applicationKey(review), review]));
	return (group: Pick<AssignmentGroup, 'delegationId' | 'singleParticipantId'>) =>
		byApplication.get(applicationKey(group));
}

/**
 * Everything the board shows, worked out from the live rows and the draft. `seated` is the roles
 * with their seats (`seatedRoles`), which change far less often than the rows: work them out once
 * per change of the roles rather than once per call.
 */
// Positional on purpose: `memoizeLast` compares each argument one level deep, which an object
// wrapping `rows` would hide from it.
export function boardState<R extends BoardRows>(rows: R, seated: readonly SeatedRole[]) {
	const live = liveState(rows);
	const { groups, incompleteSplits } = assignmentGroups({
		delegations: live.delegations,
		singleParticipants: live.singleParticipants,
		units: live.units
	});
	const converted = new Set(groups.flatMap((group) => group.singleParticipantId ?? []));
	return {
		live,
		groups,
		incompleteSplits,
		seated,
		taken: occupancy(groups),
		holdsWhole: rolesHoldingWholeDelegation(groups),
		singles: singleRoles({
			singleParticipants: live.singleParticipants,
			draft: live.draftSingleRoles,
			converted
		}),
		reviewOf: reviewLookup<R['reviews'][number]>(rows.reviews)
	};
}

export type BoardState = ReturnType<typeof boardState>;

/** How many groups and single participants applying the draft would change. */
export function pendingCount(rows: Omit<BoardRows, 'reviews'>) {
	const live = liveState(rows);
	const { groups } = assignmentGroups({
		delegations: live.delegations,
		singleParticipants: live.singleParticipants,
		units: live.units
	});
	const converted = new Set(groups.flatMap((group) => group.singleParticipantId ?? []));
	const singles = singleRoles({
		singleParticipants: live.singleParticipants,
		draft: live.draftSingleRoles,
		converted
	});
	return [...groups, ...singles].filter((entry) => entry.pending).length;
}

/** Free seats of a role on the board. */
export const freeSeats = ({
	view,
	role
}: {
	view: BoardState;
	role: { key: string; seats: number };
}) => role.seats - (view.taken.get(role.key) ?? 0);

/**
 * Whether a role needs no more groups: it is full, or a whole delegation holds it. A 4-seat nation
 * given a 3-person delegation keeps a seat free on purpose, and is not flagged as open forever.
 */
export const roleDone = ({
	view,
	role
}: {
	view: BoardState;
	role: { key: string; seats: number };
}) => freeSeats({ view, role }) <= 0 || view.holdsWhole.has(role.key);

/** Whether a group (if any) is planned to hold a role. */
export const hasRole = (group: AssignmentGroup | undefined) => !!group && !!targetKey(group.target);

/** A group still waiting for a role that the automatic assignment would consider. */
const isOpen = ({ view, group }: { view: BoardState; group: AssignmentGroup }) =>
	!targetKey(group.target) && !view.reviewOf(group)?.disqualified;

/**
 * Every size a group or a role comes in, with how many groups are open and roles not yet done.
 * `poolCounts` adds the open groups the board has not loaded, as the backend counted them per size.
 */
export function sizeOptions({
	view,
	poolCounts = new Map()
}: {
	view: BoardState;
	poolCounts?: ReadonlyMap<number, number>;
}) {
	const options = new Map<number, { size: number; openGroups: number; unfilledRoles: number }>();
	const option = (size: number) => {
		let entry = options.get(size);
		if (!entry) options.set(size, (entry = { size, openGroups: 0, unfilledRoles: 0 }));
		return entry;
	};
	for (const group of view.groups) {
		const entry = option(group.size);
		if (isOpen({ view, group })) entry.openGroups++;
	}
	for (const role of view.seated) {
		const entry = option(role.seats);
		if (!roleDone({ view, role })) entry.unfilledRoles++;
	}
	for (const [size, count] of poolCounts) {
		if (count > 0) option(size).openGroups += count;
	}
	return [...options.values()].sort((a, b) => a.size - b.size);
}

/**
 * The backend's per-size count of the pool (applied delegations without a live role), less the
 * delegations the draft touches: those reach the board as groups of their own and are counted
 * there (`sizeOptions`), so the counts need not be asked for again on every move. Each delegation
 * counts once, however many units (parts of a split) it has.
 */
export function poolCountsBesidesDraft({
	counts,
	touched,
	disqualified
}: {
	counts: ReadonlyMap<number, number>;
	touched: readonly {
		id: string;
		assignedRoleId?: Nullable<string>;
		members: readonly unknown[];
	}[];
	disqualified: (delegationId: string) => boolean;
}) {
	const result = new Map(counts);
	// A split delegation reaches the draft as one unit per part, but left the pool only once.
	const seen = new Set<string>();
	for (const delegation of touched) {
		if (seen.has(delegation.id)) continue;
		seen.add(delegation.id);
		if (delegation.assignedRoleId) continue;
		if (disqualified(delegation.id)) continue;
		const size = delegation.members.length;
		const count = result.get(size);
		if (count) result.set(size, count - 1);
	}
	return result;
}

/** The size asked for, else the first with open groups, else the smallest. */
export function pickSize({
	options,
	asked
}: {
	options: readonly { size: number; openGroups: number }[];
	asked: number;
}) {
	if (asked) return asked;
	const open = options.find((option) => option.openGroups > 0);
	return (open ?? options[0])?.size ?? 0;
}

/**
 * The seat counts a group of `size` fits into: `size` itself (the roles it fills exactly) and every
 * larger seat count a role has, with how many of those roles are not yet done. Smaller seat counts
 * are left out, they could not take the group.
 */
export function seatOptions({ view, size }: { view: BoardState; size: number }) {
	const options = new Map([[size, { seats: size, unfilledRoles: 0 }]]);
	for (const role of view.seated) {
		if (role.seats < size) continue;
		let entry = options.get(role.seats);
		if (!entry) options.set(role.seats, (entry = { seats: role.seats, unfilledRoles: 0 }));
		if (!roleDone({ view, role })) entry.unfilledRoles++;
	}
	return [...options.values()].sort((a, b) => a.seats - b.seats);
}

/** The seat count asked for if a group of `size` fits it and roles come in it, else `size`. */
export function pickSeats({
	options,
	size,
	asked
}: {
	options: readonly { seats: number }[];
	size: number;
	asked: number;
}) {
	return asked > size && options.some((option) => option.seats === asked) ? asked : size;
}

/**
 * The groups of one size without a role, in the order they are given: the backend delivers the
 * pool ordered (best rated first), so nothing is sorted here.
 */
export function poolGroups({
	view,
	size,
	showDisqualified
}: {
	view: BoardState;
	size: number;
	showDisqualified: boolean;
}) {
	return view.groups.filter(
		(group) =>
			group.size === size &&
			!targetKey(group.target) &&
			(showDisqualified || !view.reviewOf(group)?.disqualified)
	);
}

/**
 * Groups in the order of the pages their applications were loaded from, keeping their order within
 * a page, so a pool read page by page does not reshuffle as it grows. Groups whose application is on
 * no page (the draft moved them back from a role) come first.
 */
export function inPageOrder({
	groups,
	pages
}: {
	groups: readonly AssignmentGroup[];
	pages: readonly (readonly { id: string }[])[];
}) {
	const pageOf = new Map(
		pages.flatMap((page, index) => page.map((row) => [row.id, index] as const))
	);
	const position = (group: AssignmentGroup) =>
		pageOf.get(group.delegationId ?? group.singleParticipantId ?? '') ?? -1;
	return groups.toSorted((a, b) => position(a) - position(b));
}

/** The roles with `seats` seats, with the groups planned onto each. */
export function rolesWithSeats({ view, seats }: { view: BoardState; seats: number }) {
	return view.seated
		.filter((role) => role.seats === seats)
		.map((role) => ({
			...role,
			taken: view.taken.get(role.key) ?? 0,
			done: roleDone({ view, role }),
			groups: view.groups.filter((group) => targetKey(group.target) === role.key)
		}));
}

export const POOL_CONTAINER = 'pool';
export const roleContainer = (key: string) => `role:${key}`;

/** A group and the role it is to be planned for (null: none). */
export interface GroupMove {
	group: AssignmentGroup;
	target: Target | null;
}

export type DropAction =
	({ type: 'assign' } & GroupMove) | { type: 'swap'; moves: GroupMove[] } | { type: 'full' };

const sizeOf = (groups: readonly AssignmentGroup[]) =>
	groups.reduce((sum, group) => sum + group.size, 0);

/**
 * The moves that swap `group` with whatever `role` holds: the group takes the role, the groups
 * holding it take the group's role. Only between two roles, and only when both then have the seats;
 * undefined otherwise (the group holds no role or this one, the role holds nobody, or a side would
 * be over capacity).
 */
export function swapMoves({
	view,
	group,
	role
}: {
	view: BoardState;
	group: AssignmentGroup;
	role: SeatedRole;
}): GroupMove[] | undefined {
	const sourceKey = targetKey(group.target);
	if (!sourceKey || sourceKey === role.key) return undefined;
	const source = view.seated.find((candidate) => candidate.key === sourceKey);
	if (!source) return undefined;
	const holders = view.groups.filter((candidate) => targetKey(candidate.target) === role.key);
	if (holders.length === 0) return undefined;
	const roleLeft = freeSeats({ view, role }) + sizeOf(holders);
	const sourceLeft = freeSeats({ view, role: source }) + group.size;
	if (roleLeft < group.size || sourceLeft < sizeOf(holders)) return undefined;
	return [
		{ group, target: role.target },
		...holders.map((holder) => ({ group: holder, target: source.target }))
	];
}

/**
 * What dropping the group `groupKey` into `container` does, if anything: plan the role (or none,
 * in the pool), swap with the groups of a full role (`swapMoves`), or nothing but a notice that
 * the role is full.
 */
export function dropAction({
	view,
	groupKey,
	source,
	container
}: {
	view: BoardState;
	groupKey: string;
	source: string;
	container: string | null;
}): DropAction | undefined {
	const group = view.groups.find((candidate) => candidate.key === groupKey);
	if (!group || !container || container === source) return undefined;
	if (container === POOL_CONTAINER) return { type: 'assign', group, target: null };
	const role = view.seated.find((candidate) => roleContainer(candidate.key) === container);
	if (!role) return undefined;
	if (freeSeats({ view, role }) >= group.size)
		return { type: 'assign', group, target: role.target };
	// A full role swaps with the role the group comes from, so roles can be traded by dragging.
	const moves = swapMoves({ view, group, role });
	return moves ? { type: 'swap', moves } : { type: 'full' };
}

/**
 * Which mutation plans a role for a group: parts of a split delegation and converted single
 * participants through their own unit, whole delegations as such.
 */
export function assignmentMutation(group: AssignmentGroup) {
	const ownUnit = group.part || !!group.singleParticipantId;
	if (group.unitId && ownUnit) return { kind: 'unit' as const, unitId: group.unitId };
	if (group.delegationId) return { kind: 'delegation' as const, delegationId: group.delegationId };
	return undefined;
}

/** A whole delegation of more than one can be split; a part is split again from its delegation. */
export const canSplit = (group: AssignmentGroup) =>
	!!group.delegationId && group.whole && !group.part && group.size > 1;

/** A target as mutation arguments, which take no `null`. */
export const roleArgs = (target: Target | null) => ({ roleId: target?.roleId ?? undefined });

/** How a role is shown: its name, where its seats are, and the flag or icon it goes by. */
export function describeRole({
	target,
	roles,
	nationName
}: {
	target: Target;
	roles: BoardRoles;
	nationName: (code: string) => string;
}) {
	const committees = roles.committees.filter((committee) =>
		committee.roles.some((role) => role.id === target.roleId)
	);
	const nation = committees
		.flatMap((committee) => committee.roles)
		.find((role) => role.id === target.roleId)?.nation;
	if (nation) {
		return {
			title: nationName(nation.alpha3Code),
			subtitle: committees.map((committee) => committee.abbreviation).join(', '),
			alpha2Code: nation.alpha2Code,
			icon: undefined
		};
	}
	const nsa = roles.nonStateActors.find((actor) => actor.id === target.roleId);
	return {
		title: nsa?.abbreviation ?? '',
		subtitle: nsa?.name ?? '',
		alpha2Code: undefined,
		icon: nsa?.icon ?? undefined
	};
}

interface Wish {
	rank: number;
	roleId: string;
}

const wishTarget = (wish: Wish): Target => ({ roleId: wish.roleId });

/**
 * How a planned role relates to the wishes: undefined without a role or without wishes to compare
 * with (a converted single participant), else the rank it was given (undefined: not wished).
 */
export function wishStatus({
	wishes,
	target
}: {
	wishes: readonly Wish[] | undefined;
	target: Target;
}) {
	if (!targetKey(target) || !wishes) return undefined;
	return { rank: wishRank({ wishes, target }) };
}

/**
 * The border and background of a role on the board: over capacity, a swap the current drag would
 * make, full (or done), a fit for the current drag, or plain.
 */
export function roleCardTone({
	free,
	done,
	highlight,
	swappable
}: {
	free: number;
	done: boolean;
	highlight: boolean;
	swappable: boolean;
}) {
	if (free < 0) return 'border-error bg-error/10';
	if (swappable) return 'border-primary bg-primary/10 border-dashed';
	if (free === 0 || done) return 'border-success bg-success/5';
	return highlight ? 'border-primary bg-primary/10' : 'border-base-300 bg-base-200';
}

/** The border of a card on the board: excluded, flagged, planned to change, or plain. */
export function cardBorder({
	review,
	pending
}: {
	review: BoardReviewRow | undefined;
	pending: boolean;
}) {
	if (review?.disqualified) return 'border-error';
	if (review?.flagged) return 'border-warning';
	return pending ? 'border-primary border-dashed' : 'border-base-300';
}

/** The rank a delegation gave a role among its wishes, if it wished for it at all. */
export function wishRank({
	wishes,
	target
}: {
	wishes: readonly Wish[] | undefined;
	target: Target;
}) {
	const key = targetKey(target);
	if (!key || !wishes) return undefined;
	return wishes.find((wish) => targetKey(wishTarget(wish)) === key)?.rank;
}

interface ListedWish extends Wish {
	role: {
		abbreviation?: Nullable<string>;
		nation?: Nullable<{ alpha3Code: string }>;
	};
}

/** Whether a wish is the role a group holds; never, while it holds none. */
function wishMatches({ wish, target }: { wish: ListedWish; target: Target }) {
	return !!targetKey(target) && wish.roleId === target.roleId;
}

/**
 * Every wish of a delegation as a card lists it, by rank (first wish first), so the team still
 * sees which wish a role fulfils. `matches` marks the wish that is the held role, `prioritized` marks the wish the team prioritized.
 */
export function wishList({
	wishes,
	target,
	nationName,
	prioritizedRoleId
}: {
	wishes: readonly ListedWish[] | undefined;
	target: Target;
	nationName: (code: string) => string;
	prioritizedRoleId?: Nullable<string>;
}) {
	return (wishes ?? [])
		.map((wish) => ({
			key: wish.roleId,
			rank: wish.rank,
			name: wish.role.nation
				? nationName(wish.role.nation.alpha3Code)
				: (wish.role.abbreviation ?? ''),
			matches: wishMatches({ wish, target }),
			prioritized: wish.roleId === prioritizedRoleId
		}))
		.toSorted((a, b) => a.rank - b.rank);
}

/**
 * Whether a card stands out while the pointer rests on a role: one of its wishes is that role.
 * `spotlightRoleId` is the role under the pointer, undefined while none is.
 */
export function wishesSpotlitRole({
	wishRoleIds,
	spotlightRoleId
}: {
	wishRoleIds: readonly string[];
	spotlightRoleId: string | undefined;
}) {
	return spotlightRoleId !== undefined && wishRoleIds.includes(spotlightRoleId);
}

export const CONVERT_CONTAINER = 'convert';

export type SingleDropAction = { type: 'convert' } | { type: 'role'; roleId: string | undefined };

/**
 * What dropping a single participant into `container` does: turn them into a delegation, give
 * them the custom role of a role zone, or (the pool) take theirs away.
 */
export function singleDropAction({
	source,
	container
}: {
	source: string;
	container: string | null;
}): SingleDropAction | undefined {
	if (!container || container === source) return undefined;
	if (container === CONVERT_CONTAINER) return { type: 'convert' };
	if (container === POOL_CONTAINER) return { type: 'role', roleId: undefined };
	return { type: 'role', roleId: container.replace(roleContainer(''), '') };
}

/** Roles more than one group goes to while the draft changes one of them: applying merges them. */
export function mergedRoles(groups: readonly AssignmentGroup[]) {
	const byRole = Map.groupBy(groups, (group) => targetKey(group.target) ?? '');
	return new Set(
		[...byRole]
			.filter(([key, members]) => key && members.length > 1 && members.some((g) => g.pending))
			.map(([key]) => key)
	);
}

/** Which notice the finish tab shows about the release. */
export function releaseNotice({
	released,
	justApplied
}: {
	released: boolean;
	justApplied: boolean;
}) {
	if (released) return 'released' as const;
	return justApplied ? ('reminder' as const) : ('hidden' as const);
}
