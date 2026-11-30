import { afterEach, describe, expect, test, vi } from 'vitest';
import { logger } from '#lib/logger';
import { SOURCE_TIMEOUT_MS, SOURCE_USER_AGENT } from './fetchSource';
import { fetchWorldBankDataset } from './worldBank';

/** Answers every fetch with `body` as JSON, or with the given failing status. */
function respondWith(body: unknown, status = 200) {
	const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

/** 2026, so figures from before 2016 are too old */
const now = () => Date.UTC(2026, 5, 1);
const population = { indicator: 'SP.POP.TOTL', wbSource: 2, now };

const entry = (countryiso3code: string, value: unknown, date: unknown = '2024') => ({
	countryiso3code,
	value,
	date
});

describe('fetchWorldBankDataset', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		vi.useRealTimers();
	});

	test('asks the World Bank for the most recent value of every country at once', async () => {
		const fetchMock = respondWith([{}, []]);
		await fetchWorldBankDataset({ ...population, indicator: 'GOV_WGI_RL.EST', wbSource: 3 });
		expect(fetchMock).toHaveBeenCalledWith(
			'https://api.worldbank.org/v2/country/all/indicator/GOV_WGI_RL.EST?format=json&mrnev=1&per_page=400&source=3',
			{ signal: expect.any(AbortSignal), headers: { 'user-agent': SOURCE_USER_AGENT } }
		);
	});

	test('keeps the countries with a current number, by alpha-3 code', async () => {
		respondWith([
			{},
			[
				entry('KEN', 55_100_000, '2023'),
				entry('AFE', 700_000_000),
				entry('DEU', null),
				entry('FRA', '68000000'),
				entry('ESP', 48_000_000, '2012'),
				entry('ITA', 59_000_000, 'n/a'),
				entry('XKX', 1_700_000),
				null,
				'x'
			]
		]);
		expect(await fetchWorldBankDataset(population)).toEqual({
			KEN: { value: 55_100_000, year: 2023 },
			UNK: { value: 1_700_000, year: 2024 }
		});
	});

	test.each([
		['not an array', { message: 'Invalid value' }],
		['only the paging header', [{ page: 1 }]],
		['no data array', [{ page: 1 }, null]]
	])('fails for a response that is %s, so the cache keeps what it had', async (_label, body) => {
		vi.spyOn(logger, 'warn').mockImplementation(() => {});
		respondWith(body);
		expect(await fetchWorldBankDataset(population)).toBeUndefined();
	});

	test('answers an empty dataset when no country has a figure', async () => {
		respondWith([{}, [entry('KEN', null)]]);
		expect(await fetchWorldBankDataset(population)).toEqual({});
	});

	test('fails when the API answers with an error status', async () => {
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {});
		respondWith({}, 502);
		expect(await fetchWorldBankDataset(population)).toBeUndefined();
		expect(warn).toHaveBeenCalledWith('A data source refused a dataset', {
			source: 'World Bank',
			indicator: 'SP.POP.TOTL',
			status: 502
		});
	});

	test('fails when the request fails', async () => {
		vi.spyOn(logger, 'warn').mockImplementation(() => {});
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => {
				throw new TypeError('network down');
			})
		);
		expect(await fetchWorldBankDataset(population)).toBeUndefined();
	});

	test('gives up on a request the API never answers', async () => {
		vi.useFakeTimers();
		vi.spyOn(logger, 'warn').mockImplementation(() => {});
		vi.stubGlobal(
			'fetch',
			vi.fn(
				(_url: string, { signal }: { signal: AbortSignal }) =>
					new Promise<Response>((_resolve, reject) =>
						signal.addEventListener('abort', () => reject(signal.reason))
					)
			)
		);
		const result = fetchWorldBankDataset(population);
		await vi.advanceTimersByTimeAsync(SOURCE_TIMEOUT_MS);
		expect(await result).toBeUndefined();
	});

	test('gives up when the headers arrive but the body stalls', async () => {
		vi.useFakeTimers();
		vi.spyOn(logger, 'warn').mockImplementation(() => {});
		vi.stubGlobal(
			'fetch',
			vi.fn(async (_url: string, { signal }: { signal: AbortSignal }) => {
				const body = new ReadableStream({
					start(stream) {
						// the first bytes come, the rest never; aborting ends the body as real fetch does
						stream.enqueue(new TextEncoder().encode('[{}, ['));
						signal.addEventListener('abort', () => stream.error(signal.reason));
					}
				});
				return new Response(body, { status: 200 });
			})
		);
		const result = fetchWorldBankDataset(population);
		await vi.advanceTimersByTimeAsync(SOURCE_TIMEOUT_MS);
		expect(await result).toBeUndefined();
	});
});
