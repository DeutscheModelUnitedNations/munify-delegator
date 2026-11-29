import { afterEach, describe, expect, test, vi } from 'vitest';
import { SOURCE_USER_AGENT } from './fetchSource';
import { extractImfDataset, fetchImfDataset } from './imf';

const window = { oldest: 2016, newest: 2026 };

const data = {
	api: { version: '1' },
	values: {
		'': null,
		GGXWDG_NGDP: {
			XYZ: null,
			DEU: { '2024': 62.5, '2025': 63.1, '2027': 66 },
			KEN: { '2023': 73.4, '2015': 50 },
			UVK: { '2025': 17 },
			ADVEC: { '2025': 110 },
			FRA: { '2025': 'n/a' }
		}
	}
};

describe('extractImfDataset', () => {
	test("keeps each country's newest current value, no projections", () => {
		expect(extractImfDataset({ data, indicator: 'GGXWDG_NGDP', window })).toEqual({
			DEU: { value: 63.1, year: 2025 },
			KEN: { value: 73.4, year: 2023 },
			UNK: { value: 17, year: 2025 }
		});
	});

	test('fails for another indicator or an odd answer, so the cache keeps what it had', () => {
		expect(extractImfDataset({ data, indicator: 'NGDP_RPCH', window })).toBeUndefined();
		expect(
			extractImfDataset({ data: { message: 'x' }, indicator: 'GGXWDG_NGDP', window })
		).toBeUndefined();
	});
});

describe('fetchImfDataset', () => {
	afterEach(() => vi.unstubAllGlobals());

	test('asks for the years up to last year only: this year is still a projection', async () => {
		const fetchMock = vi.fn(async () => new Response(JSON.stringify(data)));
		vi.stubGlobal('fetch', fetchMock);
		await fetchImfDataset({ indicator: 'GGXWDG_NGDP', now: () => Date.UTC(2026, 0, 1) });
		expect(fetchMock).toHaveBeenCalledWith(
			'https://www.imf.org/external/datamapper/api/v1/GGXWDG_NGDP?periods=2016,2017,2018,2019,2020,2021,2022,2023,2024,2025',
			{ signal: expect.any(AbortSignal), headers: { 'user-agent': SOURCE_USER_AGENT } }
		);
	});
});
