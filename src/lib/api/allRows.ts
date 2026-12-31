import { asCount } from './queryHelpers';

/**
 * Reading a list whole. A list query answers at most `defaultLimit` rows (`src/api/rumble.ts`) and
 * says nothing about the rest, so a list that grows with a conference's people is read here page by
 * page, or shown page by page (`PagedList`). What is only counted is asked of the API's count
 * queries (`…Count`), never taken from a list's length.
 */

/** How many rows one request asks for. */
export const ROWS_PER_REQUEST = 500;

/** The same for rows that bring lists of their own along, which count towards the API's `maxRows`. */
export const NESTED_ROWS_PER_REQUEST = 50;

/** What a page of a list is asked with. Its query needs a fixed order ending in a unique column. */
export interface PageArgs {
	limit: number;
	offset: number;
}

type FetchPage<Row> = (page: PageArgs) => Promise<readonly Row[]>;

/** Reads one page after the other until one comes back short. */
async function readPages<Row>({
	fetchPage,
	size
}: {
	fetchPage: FetchPage<Row>;
	size: number;
}): Promise<Row[]> {
	const rows: Row[] = [];
	for (let offset = 0; ; offset += size) {
		const page = await fetchPage({ limit: size, offset });
		rows.push(...page);
		if (page.length < size) return rows;
	}
}

/** Every row of a list, once (an export). */
export const fetchAllRows = <Row>(fetchPage: FetchPage<Row>) =>
	readPages({ fetchPage, size: ROWS_PER_REQUEST });

/**
 * `fetchAllRows` for rows with large lists within them (delegations with their members and those
 * members' supervisors), in pages small enough for the API's `maxRows`.
 */
export const fetchAllNestedRows = <Row>(fetchPage: FetchPage<Row>) =>
	readPages({ fetchPage, size: NESTED_ROWS_PER_REQUEST });

/**
 * The pages holding `total` rows, with room for at least half a page more: rows added while the list
 * is open still fall into a page that is listened to.
 */
export function pagesFor(total: number): PageArgs[] {
	const pages = Math.floor(total / ROWS_PER_REQUEST + 0.5) + 1;
	return Array.from({ length: pages }, (_, index) => ({
		limit: ROWS_PER_REQUEST,
		offset: index * ROWS_PER_REQUEST
	}));
}

/**
 * Every row of a live list, for a page that needs all of them at once (to group or search them in
 * the browser). `count` is the list's count query, `page` its live query. Answers a reader to call
 * in a `$derived` of its own, where the live results are tracked. Order by columns that do not
 * change while the list is open, and sort what is shown afterwards: a row moving from one page to
 * another would be missed.
 */
export async function fetchAllLive<Row>({
	count,
	page
}: {
	count: () => PromiseLike<unknown>;
	page: (args: PageArgs) => Promise<{ slice(): Row[] }>;
}): Promise<() => Row[]> {
	const pages = await Promise.all(pagesFor(asCount(await count())).map(page));
	// the count may be a cached one from before the list grew
	while (pages.at(-1)?.slice().length === ROWS_PER_REQUEST) {
		pages.push(await page({ limit: ROWS_PER_REQUEST, offset: pages.length * ROWS_PER_REQUEST }));
	}
	return () => pages.flatMap((rows) => rows.slice());
}
