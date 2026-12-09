/**
 * The order of a list after `id` moved before `beforeId`, or to the end without one. Answers the
 * list unchanged for an unknown `id` or a move onto itself.
 */
export function movedBefore({
	ids,
	id,
	beforeId
}: {
	ids: readonly string[];
	id: string;
	beforeId: string | undefined;
}): string[] {
	if (!ids.includes(id) || id === beforeId) return [...ids];
	const rest = ids.filter((other) => other !== id);
	const at = beforeId === undefined ? -1 : rest.indexOf(beforeId);
	return at === -1 ? [...rest, id] : [...rest.slice(0, at), id, ...rest.slice(at)];
}

/** The order after `id` moved one place up (`-1`) or down (`1`); unchanged at either end. */
export function movedBy({ ids, id, by }: { ids: readonly string[]; id: string; by: -1 | 1 }) {
	const from = ids.indexOf(id);
	const to = from + by;
	if (from === -1 || to < 0 || to >= ids.length) return [...ids];
	const next = [...ids];
	[next[from], next[to]] = [next[to], next[from]];
	return next;
}

/**
 * The sort orders to write so `wanted` comes first, in that order, and every other row after it in
 * its present order (`current`, as listed). Ids not in `current` and repeats are ignored. Answers
 * only the rows whose order changes.
 */
export function sortOrderChanges({
	current,
	wanted
}: {
	current: readonly { id: string; sortOrder: number }[];
	wanted: readonly string[];
}) {
	const known = new Set(current.map((row) => row.id));
	const first = [...new Set(wanted.filter((id) => known.has(id)))];
	const placed = new Set(first);
	const order = [...first, ...current.map((row) => row.id).filter((id) => !placed.has(id))];
	const before = new Map(current.map((row) => [row.id, row.sortOrder]));
	return order
		.map((id, sortOrder) => ({ id, sortOrder }))
		.filter(({ id, sortOrder }) => before.get(id) !== sortOrder);
}
