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
 * The figures of `dataset` still current at `now`: a cached dataset was filtered when it was
 * fetched, and a figure ages out of the window while the cache keeps it (fetched in December, read
 * in January).
 */
export function currentFigures({ dataset, now }: { dataset: Dataset; now: number }): Dataset {
	const { oldest } = yearWindow(now);
	return Object.fromEntries(Object.entries(dataset).filter(([, { year }]) => year >= oldest));
}

/**
 * What `read` makes of a source's response, or undefined when the source did not answer usably:
 * timeout (also while the body arrives, which can stall after the headers), network, HTTP error,
 * or an answer `read` does not recognise (it answers undefined). Logged as a warning: an outage
 * is expected, the cache serves what it had rather than storing "no data" for a week.
 */
export async function fetchSource<T>({
	url,
	source,
	indicator,
	read
}: {
	url: string;
	source: string;
	indicator: string;
	read: (response: Response) => Promise<T | undefined>;
}): Promise<T | undefined> {
	// A timer of our own rather than `AbortSignal.timeout`, so tests can move it with fake timers
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), SOURCE_TIMEOUT_MS);
	try {
		const response = await fetch(url, {
			signal: controller.signal,
			headers: { 'user-agent': SOURCE_USER_AGENT }
		});
		if (!response.ok) {
			logger.warn('A data source refused a dataset', {
				source,
				indicator,
				status: response.status
			});
			return undefined;
		}
		const result = await read(response);
		if (result === undefined)
			logger.warn('A data source answered in an unknown shape', { source, indicator });
		return result;
	} catch (error) {
		logger.warn('Fetching a dataset failed', { source, indicator, err: error });
		return undefined;
	} finally {
		clearTimeout(timer);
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
