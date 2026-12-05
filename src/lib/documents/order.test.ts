import { describe, expect, it } from 'vitest';
import { movedBefore, movedBy, sortOrderChanges } from './order';

const ids = ['a', 'b', 'c', 'd'];

describe('movedBefore', () => {
	it('puts the item before another, or last without one', () => {
		expect(movedBefore({ ids, id: 'd', beforeId: 'b' })).toEqual(['a', 'd', 'b', 'c']);
		expect(movedBefore({ ids, id: 'a', beforeId: 'c' })).toEqual(['b', 'a', 'c', 'd']);
		expect(movedBefore({ ids, id: 'a', beforeId: undefined })).toEqual(['b', 'c', 'd', 'a']);
	});

	it('changes nothing for an unknown item or a drop onto itself', () => {
		expect(movedBefore({ ids, id: 'x', beforeId: 'a' })).toEqual(ids);
		expect(movedBefore({ ids, id: 'b', beforeId: 'b' })).toEqual(ids);
	});
});

describe('movedBy', () => {
	it('swaps with the neighbour, and stays at either end', () => {
		expect(movedBy({ ids, id: 'b', by: -1 })).toEqual(['b', 'a', 'c', 'd']);
		expect(movedBy({ ids, id: 'b', by: 1 })).toEqual(['a', 'c', 'b', 'd']);
		expect(movedBy({ ids, id: 'a', by: -1 })).toEqual(ids);
		expect(movedBy({ ids, id: 'd', by: 1 })).toEqual(ids);
		expect(movedBy({ ids, id: 'x', by: 1 })).toEqual(ids);
	});
});

describe('sortOrderChanges', () => {
	const current = [
		{ id: 'a', sortOrder: 0 },
		{ id: 'b', sortOrder: 1 },
		{ id: 'c', sortOrder: 2 }
	];

	it('writes only the rows whose place changes', () => {
		expect(sortOrderChanges({ current, wanted: ['b', 'a', 'c'] })).toEqual([
			{ id: 'b', sortOrder: 0 },
			{ id: 'a', sortOrder: 1 }
		]);
		expect(sortOrderChanges({ current, wanted: ['a', 'b', 'c'] })).toEqual([]);
	});

	it('keeps rows left out after the named ones, and ignores unknown ids and repeats', () => {
		expect(sortOrderChanges({ current, wanted: ['c', 'x', 'c'] })).toEqual([
			{ id: 'c', sortOrder: 0 },
			{ id: 'a', sortOrder: 1 },
			{ id: 'b', sortOrder: 2 }
		]);
	});

	it('numbers rows that shared an order', () => {
		const tied = current.map((row) => ({ ...row, sortOrder: 0 }));
		expect(sortOrderChanges({ current: tied, wanted: [] })).toEqual([
			{ id: 'b', sortOrder: 1 },
			{ id: 'c', sortOrder: 2 }
		]);
	});
});
