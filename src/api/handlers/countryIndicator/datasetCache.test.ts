import { describe, expect, test, vi } from 'vitest';
import { logger } from '#lib/logger';
import { createDatasetCache, memoryStore, type DatasetStore } from './datasetCache';
import type { Dataset } from './fetchSource';

const DAY = 24 * 60 * 60 * 1000;
const population = 'SP.POP.TOTL';
const kenya = (value: number, year = 2024): Dataset => ({ KEN: { value, year } });

/** A cache over memory with a clock the test moves and a source it scripts. */
function setup({ store = memoryStore() }: { store?: DatasetStore } = {}) {
	let time = 0;
	const answers: (Dataset | undefined)[] = [];
	const fetchDataset = vi.fn(async (_indicator: string) => answers.shift());
	const cache = createDatasetCache({ store, fetchDataset, now: () => time });
	return {
		cache,
		fetchDataset,
		answer: (...next: (Dataset | undefined)[]) => answers.push(...next),
		advance: (ms: number) => {
			time += ms;
		}
	};
}

describe('createDatasetCache', () => {
	test('fetches a dataset once and serves it from the cache for a week', async () => {
		const { cache, fetchDataset, answer, advance } = setup();
		answer(kenya(55));
		expect(await cache.dataset(population)).toEqual(kenya(55));
		advance(6 * DAY);
		expect(await cache.dataset(population)).toEqual(kenya(55));
		expect(fetchDataset).toHaveBeenCalledOnce();
		expect(fetchDataset).toHaveBeenCalledWith(population);
	});

	test('fetches again after a week', async () => {
		const { cache, fetchDataset, answer, advance } = setup();
		answer(kenya(55), kenya(56));
		await cache.dataset(population);
		advance(7 * DAY + 1);
		expect(await cache.dataset(population)).toEqual(kenya(56));
		expect(fetchDataset).toHaveBeenCalledTimes(2);
	});

	test('serves the stale dataset while the source fails, asking again after 15 minutes', async () => {
		const { cache, fetchDataset, answer, advance } = setup();
		answer(kenya(55), undefined, kenya(57));
		await cache.dataset(population);
		advance(8 * DAY);
		expect(await cache.dataset(population)).toEqual(kenya(55));
		advance(10 * 60 * 1000);
		expect(await cache.dataset(population)).toEqual(kenya(55));
		expect(fetchDataset).toHaveBeenCalledTimes(2);
		advance(6 * 60 * 1000);
		expect(await cache.dataset(population)).toEqual(kenya(57));
	});

	test('answers an empty dataset when the first fetch fails, without asking again at once', async () => {
		const { cache, fetchDataset, answer } = setup();
		answer(undefined);
		expect(await cache.dataset(population)).toEqual({});
		expect(await cache.dataset(population)).toEqual({});
		expect(fetchDataset).toHaveBeenCalledOnce();
	});

	test('keeps a dataset another instance stored while this one failed', async () => {
		const store = memoryStore();
		const { cache, answer } = setup({ store });
		answer(undefined);
		const pending = cache.dataset(population);
		// the other instance writes a fresh dataset before this one's request fails
		await store.set(
			`country-data:v1:${population}`,
			JSON.stringify({ values: kenya(9), refreshAt: 7 * DAY })
		);
		expect(await pending).toEqual(kenya(9));
		expect(await cache.dataset(population)).toEqual(kenya(9));
	});

	test('sends one request for a dataset asked for twice at once', async () => {
		const { cache, fetchDataset, answer } = setup();
		answer(kenya(1));
		const [first, second] = await Promise.all([
			cache.dataset(population),
			cache.dataset(population)
		]);
		expect(first).toEqual(second);
		expect(fetchDataset).toHaveBeenCalledOnce();
	});

	test('keeps indicators apart', async () => {
		const { cache, answer } = setup();
		answer(kenya(1), kenya(2));
		await cache.dataset(population);
		expect(await cache.dataset('NY.GDP.MKTP.CD')).toEqual(kenya(2));
	});

	test('still answers when the store fails', async () => {
		const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {});
		const failing: DatasetStore = {
			get: async () => {
				throw new Error('redis down');
			},
			set: async () => {
				throw new Error('redis down');
			}
		};
		const { cache, answer } = setup({ store: failing });
		answer(kenya(3));
		expect(await cache.dataset(population)).toEqual(kenya(3));
		expect(warn).toHaveBeenCalledWith('Reading a cached indicator dataset failed', {
			key: expect.any(String),
			err: expect.any(Error)
		});
		warn.mockRestore();
	});

	test('treats an unreadable entry as none', async () => {
		const store = memoryStore();
		await store.set(`country-data:v1:${population}`, '{"values":"x"}');
		const { cache, fetchDataset, answer } = setup({ store });
		answer(kenya(4));
		expect(await cache.dataset(population)).toEqual(kenya(4));
		expect(fetchDataset).toHaveBeenCalledOnce();
	});
});
