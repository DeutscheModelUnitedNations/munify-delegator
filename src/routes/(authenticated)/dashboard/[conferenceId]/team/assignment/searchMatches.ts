import { targetKey, type AssignmentGroup } from '#lib/assignment/state';
import type { BoardState } from './boardState';

/** The applications the board's search finds, by kind. */
export interface SearchMatches {
	delegationIds: ReadonlySet<string>;
	singleParticipantIds: ReadonlySet<string>;
}

/**
 * Everything a search found, put together: the rows on the pool's pages (the backend searched
 * them) and the matches among the applications the roles hold (`fetchSearchMatches`).
 */
export function joinMatches({
	pages,
	seated
}: {
	pages: readonly (readonly { id: string }[])[];
	seated: SearchMatches;
}): SearchMatches {
	const onPages = pages.flatMap((rows) => rows.map((row) => row.id));
	return {
		delegationIds: new Set([...seated.delegationIds, ...onPages]),
		singleParticipantIds: new Set([...seated.singleParticipantIds, ...onPages])
	};
}

/** Whether a group comes from an application the search found. */
export function groupMatches({
	group,
	matches
}: {
	group: Pick<AssignmentGroup, 'delegationId' | 'singleParticipantId'>;
	matches: SearchMatches;
}) {
	if (group.singleParticipantId) return matches.singleParticipantIds.has(group.singleParticipantId);
	return !!group.delegationId && matches.delegationIds.has(group.delegationId);
}

/**
 * Where a search finds something on the delegations board, so the size and seat tabs without
 * anything can step back: the group sizes whose pool holds a match (`poolSizes`, as the backend
 * counted them, and the groups the draft put back) or whose roles hold one, and the seat counts
 * of the roles holding one. A group in a role counts for the role's seats, and for its own size
 * when the role is not smaller (the board shows it there too, with the role's seat count).
 */
export function searchHits({
	view,
	matches,
	poolSizes,
	showDisqualified
}: {
	view: BoardState;
	matches: SearchMatches;
	poolSizes: Iterable<number>;
	showDisqualified: boolean;
}) {
	const sizes = new Set(poolSizes);
	const roleSeats = new Set<number>();
	const seatsOf = new Map(view.seated.map((role) => [role.key, role.seats]));
	for (const group of view.groups) {
		if (!groupMatches({ group, matches })) continue;
		const key = targetKey(group.target);
		const seats = key ? seatsOf.get(key) : undefined;
		if (seats !== undefined) {
			sizes.add(seats);
			roleSeats.add(seats);
			// a smaller group in a larger role shows at its own size too, with the role's seat count
			if (seats >= group.size) sizes.add(group.size);
		} else if (!key && (showDisqualified || !view.reviewOf(group)?.disqualified)) {
			sizes.add(group.size);
		}
	}
	return { sizes, roleSeats };
}

/**
 * The seat counts a search finds something in, for a group of `size`: those whose roles hold a
 * match, and `size` itself when its pool holds one (the pool shows beside the roles of `size`).
 */
export function seatHits({
	hits,
	size
}: {
	hits: { sizes: ReadonlySet<number>; roleSeats: ReadonlySet<number> };
	size: number;
}) {
	const seats = new Set(hits.roleSeats);
	if (hits.sizes.has(size)) seats.add(size);
	return seats;
}

/**
 * The pool's per-size count of a search, less the delegations the draft took into a role: those
 * are still without a live role, so the backend counts them, but the board shows them in a role.
 */
export function searchedPoolSizes({
	counts,
	drafted
}: {
	counts: ReadonlyMap<number, number>;
	/** The sizes of the matching delegations the draft gives a role, one per delegation. */
	drafted: readonly number[];
}) {
	const left = new Map(counts);
	for (const size of drafted) left.set(size, (left.get(size) ?? 0) - 1);
	return [...left].flatMap(([size, count]) => (count > 0 ? [size] : []));
}

/**
 * The sizes of the matching delegations the draft gives a role, one per delegation (a split one
 * has a unit per part), for `searchedPoolSizes`.
 */
export function draftedSizes({
	units,
	matches
}: {
	units: readonly {
		roleId?: string | null;
		sourceDelegation?: {
			id: string;
			assignedRoleId?: string | null;
			members: readonly unknown[];
		} | null;
	}[];
	matches: SearchMatches;
}) {
	const sizes = new Map<string, number>();
	for (const { roleId, sourceDelegation: delegation } of units) {
		if (!roleId || !delegation || delegation.assignedRoleId) continue;
		if (matches.delegationIds.has(delegation.id))
			sizes.set(delegation.id, delegation.members.length);
	}
	return [...sizes.values()];
}
