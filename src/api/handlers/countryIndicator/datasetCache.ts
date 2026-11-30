import type { Redis } from 'ioredis';
import { z } from 'zod';
import { logger } from '#lib/logger';
import type { Dataset } from './fetchSource';

/**
 * Indicator datasets (one indicator, every country) cached so a dashboard does not wait on (or
 * fail with) the source. Figures change about once a year: a fetched dataset is served for a
 * week, then fetched again; one the source does not answer for is served as it was (stale) and
 * asked for again after a quarter of an hour, so an outage neither empties the page nor sends
 * every view to the source. The cache is Redis when there is one, shared by every instance, else
 * this process's memory: the figures are public, nobody's data.
 */

const FRESH_MS = 7 * 24 * 60 * 60 * 1000;
const RETRY_MS = 15 * 60 * 1000;
/** How long Redis keeps an entry at all; a stale dataset is better than none. */
const KEEP_SECONDS = 180 * 24 * 60 * 60;
const KEY_PREFIX = 'country-data:v1';

/** A cached dataset and the moment it should be fetched again. */
type CacheEntry = { values: Dataset; refreshAt: number };

const cacheEntry = z.object({
	values: z.record(z.string(), z.object({ value: z.number(), year: z.number().int() })),
	refreshAt: z.number()
});

/** Where entries live; `get` answers undefined for none. */
export type DatasetStore = {
	get(key: string): Promise<string | undefined>;
	set(key: string, value: string): Promise<void>;
};

export function memoryStore(): DatasetStore {
	const entries = new Map<string, string>();
	return {
		get: async (key) => entries.get(key),
		set: async (key, value) => {
			entries.set(key, value);
		}
	};
}

export function redisStore(redis: Redis): DatasetStore {
	return {
		get: async (key) => (await redis.get(key)) ?? undefined,
		set: async (key, value) => {
			await redis.set(key, value, 'EX', KEEP_SECONDS);
		}
	};
}

/** Fetches one indicator's dataset; undefined when the source did not answer usably. */
export type DatasetFetcher = (indicator: string) => Promise<Dataset | undefined>;

export function createDatasetCache({
	store,
	fetchDataset,
	now = Date.now
}: {
	store: DatasetStore;
	fetchDataset: DatasetFetcher;
	now?: () => number;
}) {
	/** One request per dataset at a time, however many dashboards ask for it at once. */
	const inFlight = new Map<string, Promise<Dataset>>();

	async function read(key: string): Promise<CacheEntry | undefined> {
		try {
			const raw = await store.get(key);
			if (raw === undefined) return undefined;
			const parsed = cacheEntry.safeParse(JSON.parse(raw));
			return parsed.success ? parsed.data : undefined;
		} catch (error) {
			logger.warn('Reading a cached indicator dataset failed', { key, err: error });
			return undefined;
		}
	}

	async function write(key: string, entry: CacheEntry) {
		try {
			await store.set(key, JSON.stringify(entry));
		} catch (error) {
			logger.warn('Caching an indicator dataset failed', { key, err: error });
		}
	}

	async function refresh({
		key,
		indicator,
		cached
	}: {
		key: string;
		indicator: string;
		cached: CacheEntry | undefined;
	}): Promise<Dataset> {
		const fetched = await fetchDataset(indicator);
		if (fetched) {
			await write(key, { values: fetched, refreshAt: now() + FRESH_MS });
			return fetched;
		}
		// Another instance sharing the cache may have stored a dataset meanwhile: keep that rather
		// than overwriting it with this instance's older snapshot
		const current = await read(key);
		if (current && current.refreshAt > now()) return current.values;
		const kept = (current ?? cached)?.values ?? {};
		await write(key, { values: kept, refreshAt: now() + RETRY_MS });
		return kept;
	}

	async function dataset(indicator: string): Promise<Dataset> {
		const key = `${KEY_PREFIX}:${indicator}`;
		const cached = await read(key);
		if (cached && cached.refreshAt > now()) return cached.values;

		const running = inFlight.get(key);
		if (running) return running;
		const request = refresh({ key, indicator, cached }).finally(() => inFlight.delete(key));
		inFlight.set(key, request);
		return request;
	}

	return { dataset };
}

export type DatasetCache = ReturnType<typeof createDatasetCache>;
