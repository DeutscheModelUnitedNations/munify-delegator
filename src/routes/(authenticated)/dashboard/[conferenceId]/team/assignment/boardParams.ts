/**
 * What the delegations tab keeps in its URL: the group size shown (0: pick one), the seat count of
 * the roles shown (0: the same as the group size) and the filter.
 */
export interface BoardParams {
	size: number;
	seats: number;
	disqualified: boolean;
}

const positiveInt = (value: string | null) => {
	const number = Number(value);
	return Number.isInteger(number) && number > 0 ? number : 0;
};

/** The board's parameters from a URL, in the format links to it have always used. */
export function boardParams(search: Pick<URLSearchParams, 'get'>): BoardParams {
	return {
		size: positiveInt(search.get('size')),
		seats: positiveInt(search.get('seats')),
		disqualified: search.get('disqualified') === 'true'
	};
}

/** `url` with the board's parameters in it; defaults are left out. */
export function withBoardParams({ url, params }: { url: URL; params: BoardParams }) {
	const next = new URL(url);
	for (const key of ['size', 'seats'] as const) {
		if (params[key] > 0) next.searchParams.set(key, String(params[key]));
		else next.searchParams.delete(key);
	}
	if (params.disqualified) next.searchParams.set('disqualified', 'true');
	else next.searchParams.delete('disqualified');
	return next;
}
