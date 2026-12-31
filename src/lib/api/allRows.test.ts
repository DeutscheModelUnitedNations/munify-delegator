import { describe, expect, test, vi } from 'vitest';
import {
	fetchAllLive,
	fetchAllNestedRows,
	fetchAllRows,
	NESTED_ROWS_PER_REQUEST,
	pagesFor,
	ROWS_PER_REQUEST
} from './allRows';

const table = (size: number) => Array.from({ length: size }, (_, index) => index);

describe('fetchAllRows', () => {
	test.each([0, 1, ROWS_PER_REQUEST, ROWS_PER_REQUEST + 1, 2 * ROWS_PER_REQUEST + 7])(
		'reads all of %i rows',
		async (size) => {
			const rows = table(size);
			const read = await fetchAllRows(async ({ limit, offset }) =>
				rows.slice(offset, offset + limit)
			);
			expect(read).toEqual(rows);
		}
	);

	test('stops at the first short page', async () => {
		const fetchPage = vi.fn(async () => [1, 2]);
		await fetchAllRows(fetchPage);
		expect(fetchPage).toHaveBeenCalledTimes(1);
	});
});

describe('fetchAllNestedRows', () => {
	test('reads every row in the smaller pages', async () => {
		const rows = table(2 * NESTED_ROWS_PER_REQUEST + 3);
		const limits: number[] = [];
		const read = await fetchAllNestedRows(async ({ limit, offset }) => {
			limits.push(limit);
			return rows.slice(offset, offset + limit);
		});
		expect(read).toEqual(rows);
		expect(limits).toEqual(Array.from({ length: 3 }, () => NESTED_ROWS_PER_REQUEST));
	});
});

describe('pagesFor', () => {
	test('leaves room for at least half a page of new rows', () => {
		for (const total of [0, 1, 249, 250, 499, 500, 750, 999, 1000, 4321]) {
			const pages = pagesFor(total);
			expect(pages.length * ROWS_PER_REQUEST - total).toBeGreaterThanOrEqual(ROWS_PER_REQUEST / 2);
		}
	});

	test('asks once for a short list', () => {
		expect(pagesFor(12)).toEqual([{ limit: ROWS_PER_REQUEST, offset: 0 }]);
	});
});

describe('fetchAllLive', () => {
	test('reads past one page, and follows the pages when read again', async () => {
		const rows = table(ROWS_PER_REQUEST + 3);
		const read = await fetchAllLive({
			count: async () => rows.length,
			page: async ({ limit, offset }) => ({ slice: () => rows.slice(offset, offset + limit) })
		});
		expect(read()).toEqual(rows);
		rows.push(-1);
		expect(read().at(-1)).toBe(-1);
	});
});
