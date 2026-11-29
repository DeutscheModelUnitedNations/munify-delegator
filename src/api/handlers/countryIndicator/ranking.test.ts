import { describe, expect, test } from 'vitest';
import { median, standingIn } from './ranking';

const dataset = {
	AAA: { value: 10, year: 2024 },
	BBB: { value: 30, year: 2024 },
	CCC: { value: 20, year: 2023 },
	DDD: { value: 30, year: 2024 }
};

describe('median', () => {
	test.each([
		[[], undefined],
		[[3], 3],
		[[3, 1, 2], 2],
		[[4, 1, 3, 2], 2.5]
	])('of %j is %j', (values, expected) => {
		expect(median(values)).toBe(expected);
	});
});

describe('standingIn', () => {
	test('ranks the highest value first, sharing a rank on ties', () => {
		expect(standingIn({ dataset, alpha3Code: 'BBB' })).toEqual({ rank: 1, count: 4, median: 25 });
		expect(standingIn({ dataset, alpha3Code: 'DDD' })?.rank).toBe(1);
		expect(standingIn({ dataset, alpha3Code: 'CCC' })?.rank).toBe(3);
		expect(standingIn({ dataset, alpha3Code: 'AAA' })?.rank).toBe(4);
	});

	test('counts only the members of a group', () => {
		const members = (code: string) => code === 'AAA' || code === 'CCC';
		expect(standingIn({ dataset, alpha3Code: 'CCC', members })).toEqual({
			rank: 1,
			count: 2,
			median: 15
		});
	});

	test('has no standing for a country without a figure', () => {
		expect(standingIn({ dataset, alpha3Code: 'EEE' })).toBeUndefined();
	});
});
