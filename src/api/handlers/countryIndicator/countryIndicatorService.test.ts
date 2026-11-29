import { describe, expect, test, vi } from 'vitest';
import { COUNTRY_INDICATOR_CODES } from '#lib/countryStats/indicators';
import { indicatorsOfGroup } from '#lib/countryStats/catalogue';
import {
	countryComparison,
	countryComparisonArgsSchema,
	countryFigures,
	countryIndicatorsArgsSchema
} from './countryIndicatorService';
import type { DatasetCache } from './datasetCache';

vi.mock('$app/env/private', () => ({ REDIS_URL: undefined }));

/** Every indicator answers the same countries: Kenya, Uganda (African Group), Germany (WEOG) */
const cache: DatasetCache = {
	dataset: vi.fn(async () => ({
		KEN: { value: 20, year: 2024 },
		UGA: { value: 10, year: 2023 },
		DEU: { value: 30, year: 2025 }
	}))
};

describe('countryFigures', () => {
	test('answers every figure card in order, null where a country has none', async () => {
		const kenya = await countryFigures({ alpha3Code: 'KEN', cache });
		expect(kenya.map(({ indicator }) => indicator)).toEqual(COUNTRY_INDICATOR_CODES);
		expect(kenya[0]).toEqual({ indicator: 'SP.POP.TOTL', value: 20, year: 2024 });
		const france = await countryFigures({ alpha3Code: 'FRA', cache });
		expect(france[0]).toEqual({ indicator: 'SP.POP.TOTL', value: null, year: null });
	});
});

describe('countryComparison', () => {
	test("answers every indicator of the group with each country's standing", async () => {
		const indicators = await countryComparison({
			group: 'governance',
			alpha3Codes: ['KEN', 'DEU', 'FRA'],
			cache
		});
		expect(indicators.map(({ indicator }) => indicator)).toEqual(indicatorsOfGroup('governance'));
		const [first] = indicators;
		expect(first).toMatchObject({ group: 'governance', worldCount: 3, worldMedian: 20 });
		expect(first?.countries).toEqual([
			{
				alpha3Code: 'KEN',
				value: 20,
				year: 2024,
				world: { rank: 2, count: 3, median: 20 },
				regionalGroup: 'African Group',
				region: { rank: 1, count: 2, median: 15 }
			},
			{
				alpha3Code: 'DEU',
				value: 30,
				year: 2025,
				world: { rank: 1, count: 3, median: 20 },
				regionalGroup: 'Western European and Others Group',
				region: { rank: 1, count: 1, median: 30 }
			},
			{
				alpha3Code: 'FRA',
				value: null,
				year: null,
				world: undefined,
				regionalGroup: 'Western European and Others Group',
				region: undefined
			}
		]);
	});

	test('has no regional group for a country that is no UN member state', async () => {
		const [first] = await countryComparison({ group: 'society', alpha3Codes: ['UNK'], cache });
		expect(first?.countries[0]?.regionalGroup).toBeUndefined();
	});
});

describe('countryIndicatorsArgsSchema', () => {
	test('takes a known code in any case', () => {
		expect(countryIndicatorsArgsSchema.parse({ alpha3Code: 'ken' })).toEqual({
			alpha3Code: 'KEN'
		});
	});

	test.each(['XXX', 'DE', '', 'KEN;DROP'])('refuses %j', (alpha3Code) => {
		expect(countryIndicatorsArgsSchema.safeParse({ alpha3Code }).success).toBe(false);
	});
});

describe('countryComparisonArgsSchema', () => {
	test('takes a known group and codes, dropping repeated ones', () => {
		expect(
			countryComparisonArgsSchema.parse({ group: 'economy', alpha3Codes: ['ken', 'KEN', 'DEU'] })
		).toEqual({ group: 'economy', alpha3Codes: ['KEN', 'DEU'] });
	});

	test.each([
		{ group: 'sports', alpha3Codes: ['KEN'] },
		{ group: 'economy', alpha3Codes: [] },
		{ group: 'economy', alpha3Codes: ['XXX'] },
		{ group: 'economy', alpha3Codes: Array.from({ length: 201 }, () => 'KEN') }
	])('refuses %j', (args) => {
		expect(countryComparisonArgsSchema.safeParse(args).success).toBe(false);
	});
});
