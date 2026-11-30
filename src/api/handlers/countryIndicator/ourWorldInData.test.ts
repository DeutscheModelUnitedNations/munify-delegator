import { afterEach, describe, expect, test, vi } from 'vitest';
import { SOURCE_USER_AGENT } from './fetchSource';
import { csvFields, extractOwidDataset, fetchOwidDataset } from './ourWorldInData';

const window = { oldest: 2016, newest: 2026 };

const csv = [
	'entity,code,year,hdi__sex_total,owid_region',
	'Kenya,KEN,2022,0.626,Africa',
	'Kenya,KEN,2023,0.628,Africa',
	'Germany,DEU,2014,0.93,Europe',
	'World,OWID_WRL,2023,0.756,',
	'Kosovo,OWID_KOS,2023,0.8,Europe',
	'"Bonaire, Sint Eustatius and Saba",BES,2023,0.9,',
	'Africa,,2023,0.55,',
	'Uganda,UGA,2023,,Africa',
	'Chad,TCD,2031,0.4,Africa'
].join('\n');

describe('csvFields', () => {
	test('splits on commas outside quotes', () => {
		expect(csvFields('"Bonaire, Sint Eustatius and Saba",BES,2023')).toEqual([
			'Bonaire, Sint Eustatius and Saba',
			'BES',
			'2023'
		]);
		expect(csvFields('"say ""hi""",X')).toEqual(['say "hi"', 'X']);
	});
});

describe('extractOwidDataset', () => {
	test("keeps each country's newest current value", () => {
		expect(extractOwidDataset({ csv, window })).toEqual({
			KEN: { value: 0.628, year: 2023 },
			UNK: { value: 0.8, year: 2023 },
			BES: { value: 0.9, year: 2023 }
		});
	});

	test('fails for a file that is no OWID chart, so the cache keeps what it had', () => {
		expect(extractOwidDataset({ csv: '<html>', window })).toBeUndefined();
	});
});

describe('fetchOwidDataset', () => {
	afterEach(() => vi.unstubAllGlobals());

	test("asks for the chart's full CSV", async () => {
		const fetchMock = vi.fn(async () => new Response(csv));
		vi.stubGlobal('fetch', fetchMock);
		const dataset = await fetchOwidDataset({
			slug: 'human-development-index',
			now: () => Date.UTC(2026, 0, 1)
		});
		expect(fetchMock).toHaveBeenCalledWith(
			'https://ourworldindata.org/grapher/human-development-index.csv?v=1&csvType=full&useColumnShortNames=true',
			{ signal: expect.any(AbortSignal), headers: { 'user-agent': SOURCE_USER_AGENT } }
		);
		expect(dataset?.KEN).toEqual({ value: 0.628, year: 2023 });
	});
});
