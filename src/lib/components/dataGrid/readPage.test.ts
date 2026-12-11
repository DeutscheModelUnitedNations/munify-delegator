import { describe, expect, it } from 'vitest';
import type { GridPage } from './dataSource';
import type { GroupCount } from '#lib/dataGrid/grouping';
import { readGroups, readPage } from './readPage';

/** A holder whose reader is, at runtime, a symbol, as an awaited `$derived` without a value holds. */
function holdingMarker<Read>(): { read?: Read } {
	const holder: { read?: Read } = {};
	Object.defineProperty(holder, 'read', { value: Symbol('uninitialized') });
	return holder;
}

describe('readPage', () => {
	it('answers what the reader answers', () => {
		const page: GridPage<string> = { rows: ['a', 'b'], total: 7 };
		expect(readPage(() => page)).toEqual({ rows: ['a', 'b'], total: 7 });
	});

	it('answers an empty page while the reader has no value yet', () => {
		expect(readPage<string>(undefined)).toEqual({ rows: [], total: 0 });
	});

	it('answers an empty page for a value that is no reader (Svelte’s uninitialized marker)', () => {
		expect(readPage(holdingMarker<() => GridPage<string>>().read)).toEqual({ rows: [], total: 0 });
	});

	it('answers an empty page when the reader answers none', () => {
		expect(readPage<string>(() => undefined)).toEqual({ rows: [], total: 0 });
	});

	it('counts the rows when the total is missing', () => {
		expect(readPage(() => ({ rows: ['a'], total: Number.NaN }))).toEqual({
			rows: ['a'],
			total: 1
		});
	});
});

describe('readGroups', () => {
	it('answers what the reader answers', () => {
		expect(readGroups(() => [{ value: 'x', count: 2 }])).toEqual([{ value: 'x', count: 2 }]);
	});

	it('answers no groups while there is no reader or no answer', () => {
		expect(readGroups(undefined)).toEqual([]);
		expect(readGroups(() => undefined)).toEqual([]);
		expect(readGroups(holdingMarker<() => GroupCount[]>().read)).toEqual([]);
	});
});
