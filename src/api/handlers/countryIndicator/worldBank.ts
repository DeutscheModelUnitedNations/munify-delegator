import { z } from 'zod';
import worldCountries from 'world-countries';
import { logger } from '#lib/logger';

/** How long a dataset may take before the request counts as failed; the API sometimes never answers. */
export const WB_TIMEOUT_MS = 15_000;

/** Values older than this many years count as none: the cards and ranks show current figures. */
const MAX_AGE_YEARS = 10;

/** A figure: a country's most recent value of an indicator and the year it is for. */
export type Figure = { value: number; year: number };

/** One indicator for every country that has a current figure, by uppercase alpha-3 code. */
export type Dataset = Record<string, Figure>;

const knownAlpha3Codes = new Set(worldCountries.map(({ cca3 }) => cca3));

/** Where the World Bank's code differs from world-countries' (Kosovo has no ISO code). */
const WORLD_BANK_CODES: Record<string, string> = { XKX: 'UNK' };

/**
 * The most recent value of `indicator` for every country from the World Bank's open API, in one
 * request (`country/all`, `mrnev=1`: most recent non-empty value). Regional aggregates
 * ("Africa Eastern and Southern") and values older than `MAX_AGE_YEARS` are left out.
 * `undefined` when the API did not answer usably (timeout, network, HTTP error), so the cache
 * keeps what it had.
 */
export async function fetchWorldBankDataset({
	indicator,
	wbSource,
	now = Date.now
}: {
	indicator: string;
	wbSource: number;
	now?: () => number;
}): Promise<Dataset | undefined> {
	const url = `https://api.worldbank.org/v2/country/all/indicator/${encodeURIComponent(indicator)}?format=json&mrnev=1&per_page=400&source=${wbSource}`;
	try {
		// A timer of our own rather than `AbortSignal.timeout`, so tests can move it with fake timers
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), WB_TIMEOUT_MS);
		const response = await fetch(url, { signal: controller.signal }).finally(() =>
			clearTimeout(timer)
		);
		if (!response.ok) {
			logger.warn('The World Bank API refused a dataset', { indicator, status: response.status });
			return undefined;
		}
		const oldestYear = new Date(now()).getUTCFullYear() - MAX_AGE_YEARS;
		return extractDataset({ data: await response.json(), oldestYear });
	} catch (error) {
		logger.warn('Fetching a dataset from the World Bank failed', { indicator, err: error });
		return undefined;
	}
}

/** An entry of the data page; anything that is not one carrying a number counts as no value. */
const indicatorEntry = z
	.object({
		countryiso3code: z.string(),
		value: z.number(),
		date: z.coerce.number().int()
	})
	.nullable()
	.catch(null);

/** The API answers `[paging, entries]`; an unknown indicator answers a message instead. */
const indicatorResponse = z.tuple([z.unknown(), z.array(indicatorEntry)], z.unknown());

function extractDataset({ data, oldestYear }: { data: unknown; oldestYear: number }): Dataset {
	const parsed = indicatorResponse.safeParse(data);
	if (!parsed.success) return {};
	const [, entries] = parsed.data;
	const dataset: Dataset = {};
	for (const entry of entries) {
		if (!entry || entry.date < oldestYear) continue;
		const code = WORLD_BANK_CODES[entry.countryiso3code] ?? entry.countryiso3code;
		if (knownAlpha3Codes.has(code)) dataset[code] = { value: entry.value, year: entry.date };
	}
	return dataset;
}
