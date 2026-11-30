import { describe, expect, test, vi } from 'vitest';
import { COUNTRY_INDICATOR_CODES } from '#lib/countryStats/indicators';
import { indicatorsOfGroup } from '#lib/countryStats/catalogue';
import {
	countryComparison,
	countryComparisonArgsSchema,
	countryFigures,
	countryIndicatorsArgsSchema,
	datasetFetcher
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

	test('leaves out a cached figure that aged out of the ten years since it was fetched', async () => {
		const now = () => Date.UTC(2034, 0, 1);
		const uganda = await countryFigures({ alpha3Code: 'UGA', cache, now });
		expect(uganda[0]).toEqual({ indicator: 'SP.POP.TOTL', value: null, year: null });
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

	test('counts and ranks only figures still current, from one snapshot', async () => {
		// in 2034 Uganda's 2023 figure is older than ten years
		const [first] = await countryComparison({
			group: 'governance',
			alpha3Codes: ['KEN', 'UGA'],
			cache,
			now: () => Date.UTC(2034, 0, 1)
		});
		expect(first).toMatchObject({ worldCount: 2, worldMedian: 25 });
		expect(first?.countries).toEqual([
			expect.objectContaining({
				alpha3Code: 'KEN',
				world: { rank: 2, count: 2, median: 25 },
				region: { rank: 1, count: 1, median: 20 }
			}),
			expect.objectContaining({
				alpha3Code: 'UGA',
				value: null,
				world: undefined,
				region: undefined
			})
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

describe('datasetFetcher', () => {
	const kenya = { KEN: { value: 1, year: 2024 } };
	const setup = () => {
		const sources = {
			worldBank: vi.fn(async () => kenya),
			owid: vi.fn(async () => kenya),
			imf: vi.fn(async () => kenya)
		};
		return { sources, fetchDataset: datasetFetcher(sources) };
	};

	test.each([
		['a WDI indicator', 'SP.POP.TOTL', 'worldBank', { indicator: 'SP.POP.TOTL', wbSource: 2 }],
		[
			'a governance indicator',
			'GOV_WGI_RL.EST',
			'worldBank',
			{ indicator: 'GOV_WGI_RL.EST', wbSource: 3 }
		],
		['an Our World in Data chart', 'HDI', 'owid', { slug: 'human-development-index' }],
		['an IMF indicator', 'IMF_GOV_DEBT', 'imf', { indicator: 'GGXWDG_NGDP' }]
	] as const)('asks the source of %s', async (_label, code, source, args) => {
		const { sources, fetchDataset } = setup();
		expect(await fetchDataset(code)).toEqual(kenya);
		expect(sources[source]).toHaveBeenCalledWith(args);
	});

	test('asks no source for a code the catalogue does not know', async () => {
		const { sources, fetchDataset } = setup();
		expect(await fetchDataset('NOT.A.CODE')).toBeUndefined();
		expect(sources.worldBank).not.toHaveBeenCalled();
		expect(sources.owid).not.toHaveBeenCalled();
		expect(sources.imf).not.toHaveBeenCalled();
	});
});
