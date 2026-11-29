import worldCountries from 'world-countries';
import { logger } from '#lib/logger';

/** How long a dataset may take before the request counts as failed; sources sometimes never answer. */
export const SOURCE_TIMEOUT_MS = 15_000;

/**
 * Who asks: the IMF refuses Node's default user agent (`node`) and bare names with 403; a name
 * with a URL to the project is answered, and tells every source who is calling.
 */
export const SOURCE_USER_AGENT =
	'MUNify-DELEGATOR/1.0 (+https://github.com/DeutscheModelUnitedNations/munify-delegator)';

/** Values older than this many years count as none: the cards and ranks show current figures. */
const MAX_AGE_YEARS = 10;

/** A figure: a country's most recent value of an indicator and the year it is for. */
export type Figure = { value: number; year: number };

/** One indicator for every country that has a current figure, by uppercase alpha-3 code. */
export type Dataset = Record<string, Figure>;

const knownAlpha3Codes = new Set(worldCountries.map(({ cca3 }) => cca3));

/** Kosovo has no ISO code; world-countries calls it UNK, the sources each something else. */
const KOSOVO_CODES = new Set(['XKX', 'OWID_KOS', 'UVK']);

/** The world-countries code of a source's country code; undefined for aggregates and unknowns. */
function countryCodeOf(code: string): string | undefined {
	const upper = code.toUpperCase();
	const known = KOSOVO_CODES.has(upper) ? 'UNK' : upper;
	return knownAlpha3Codes.has(known) ? known : undefined;
}

/** The oldest year a figure may be for, and the newest (no projections), at `now`. */
export function yearWindow(now: number): { oldest: number; newest: number } {
	const newest = new Date(now).getUTCFullYear();
	return { oldest: newest - MAX_AGE_YEARS, newest };
}

/**
 * The response of a source, or undefined when it did not answer usably (timeout, network, HTTP
 * error), logged as a warning: an outage is expected, the cache serves what it had.
 */
export async function fetchSource({
	url,
	source,
	indicator
}: {
	url: string;
	source: string;
	indicator: string;
}): Promise<Response | undefined> {
	try {
		// A timer of our own rather than `AbortSignal.timeout`, so tests can move it with fake timers
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), SOURCE_TIMEOUT_MS);
		const response = await fetch(url, {
			signal: controller.signal,
			headers: { 'user-agent': SOURCE_USER_AGENT }
		}).finally(() => clearTimeout(timer));
		if (response.ok) return response;
		logger.warn('A data source refused a dataset', { source, indicator, status: response.status });
		return undefined;
	} catch (error) {
		logger.warn('Fetching a dataset failed', { source, indicator, err: error });
		return undefined;
	}
}

/** Adds a figure when it is a current one and newer than what the dataset has for the country. */
export function addFigure({
	dataset,
	code,
	figure,
	window
}: {
	dataset: Dataset;
	code: string;
	figure: Figure;
	window: { oldest: number; newest: number };
}) {
	const country = countryCodeOf(code);
	if (!country || figure.year < window.oldest || figure.year > window.newest) return;
	const known = dataset[country];
	if (!known || known.year < figure.year) dataset[country] = figure;
}
