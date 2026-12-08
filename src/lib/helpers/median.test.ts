import { describe, expect, test } from 'vitest';
import { median } from './median';

describe('median', () => {
	test.each([
		[[], undefined],
		[[3], 3],
		[[5, 1, 3], 3],
		[[4, 1, 3, 2], 2.5]
	])('of %j is %j', (values, expected) => {
		expect(median(values)).toBe(expected);
	});

	test('leaves the values it is given in their order', () => {
		const values = [3, 1, 2];
		median(values);
		expect(values).toEqual([3, 1, 2]);
	});
});
