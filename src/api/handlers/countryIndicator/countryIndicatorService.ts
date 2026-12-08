import { z } from 'zod';
import worldCountries from 'world-countries';
import { m } from '#lib/paraglide/messages';
import { redisClient } from '#api/services/redisClient';
import {
	catalogueEntry,
	INDICATOR_GROUPS,
	indicatorsOfGroup,
	type IndicatorGroup
} from '#lib/countryStats/catalogue';
import { COUNTRY_INDICATOR_CODES, type CountryIndicatorCode } from '#lib/countryStats/indicators';
import { regionalGroups, type RegionalGroup } from '#lib/helpers/seatPlanning/unMembers';
import {
	createDatasetCache,
	memoryStore,
	redisStore,
	type DatasetCache,
	type DatasetFetcher
} from './datasetCache';
import { median } from '#lib/helpers/median';
import { standingIn, type Standing } from './ranking';
import { currentFigures } from './fetchSource';
import { fetchImfDataset } from './imf';
import { fetchOwidDataset } from './ourWorldInData';
import { fetchWorldBankDataset } from './worldBank';

/**
 * The figures of the country information (cards) and of comparing countries, read from cached
 * indicator datasets (`datasetCache.ts`). Which indicators there are and where each comes from is
 * the catalogue's (`#lib/countryStats/catalogue`).
 */

/** The fetchers of each source, injectable for tests */
type SourceFetchers = {
	worldBank: typeof fetchWorldBankDataset;
	owid: typeof fetchOwidDataset;
	imf: typeof fetchImfDataset;
};

/** Fetches a catalogue indicator from the source the catalogue names; none for an unknown code */
export function datasetFetcher(
	sources: SourceFetchers = {
		worldBank: fetchWorldBankDataset,
		owid: fetchOwidDataset,
		imf: fetchImfDataset
	}
): DatasetFetcher {
	return async (indicator) => {
		const source = catalogueEntry(indicator)?.source;
		switch (source?.provider) {
			case 'worldBank':
				return sources.worldBank({ indicator, wbSource: source.wbSource });
			case 'owid':
				return sources.owid({ slug: source.slug });
			case 'imf':
				return sources.imf({ indicator: source.indicator });
			case undefined:
				return undefined;
		}
	};
}

const redis = redisClient({ lazyConnect: true });
const datasetCache = createDatasetCache({
	store: redis ? redisStore(redis) : memoryStore(),
	fetchDataset: datasetFetcher()
});

const knownAlpha3Codes = new Set(worldCountries.map(({ cca3 }) => cca3));

const isRegionalGroup = (value: string): value is RegionalGroup =>
	regionalGroups.some((group) => group === value);

/** The UN regional group of each UN member state, by alpha-3 code */
const regionalGroupOf = new Map<string, RegionalGroup>(
	worldCountries.flatMap(({ cca3, unRegionalGroup }) =>
		isRegionalGroup(unRegionalGroup) ? [[cca3, unRegionalGroup] as const] : []
	)
);

const alpha3Code = z
	.string()
	.transform((code) => code.toUpperCase())
	.refine((code) => knownAlpha3Codes.has(code), { error: () => m.unknownCountryCode() });

export const countryIndicatorsArgsSchema = z.looseObject({ alpha3Code });

/** A committee has at most a couple of hundred seats; more codes is no committee */
const MAX_COMPARED_COUNTRIES = 200;

export const countryComparisonArgsSchema = z.looseObject({
	group: z.enum(INDICATOR_GROUPS, { error: () => m.unknownIndicatorGroup() }),
	alpha3Codes: z
		.array(alpha3Code)
		.min(1)
		.max(MAX_COMPARED_COUNTRIES)
		.transform((codes) => [...new Set(codes)])
});

export type CountryFigure = {
	indicator: CountryIndicatorCode;
	value: number | null;
	year: number | null;
};

/** Every figure card of the country information for `alpha3Code`, in display order. */
export async function countryFigures({
	alpha3Code,
	cache = datasetCache,
	now = Date.now
}: {
	alpha3Code: string;
	cache?: DatasetCache;
	now?: () => number;
}): Promise<CountryFigure[]> {
	return Promise.all(
		COUNTRY_INDICATOR_CODES.map(async (indicator) => {
			const dataset = currentFigures({ dataset: await cache.dataset(indicator), now: now() });
			const figure = dataset[alpha3Code];
			return { indicator, value: figure?.value ?? null, year: figure?.year ?? null };
		})
	);
}

export type ComparedCountry = {
	alpha3Code: string;
	value: number | null;
	year: number | null;
	world: Standing | undefined;
	regionalGroup: RegionalGroup | undefined;
	region: Standing | undefined;
};

export type ComparedIndicator = {
	indicator: string;
	group: IndicatorGroup;
	/** How many countries have a current figure, and their median */
	worldCount: number;
	worldMedian: number | null;
	countries: ComparedCountry[];
};

/**
 * Every indicator of `group` for `alpha3Codes`: each country's figure, its rank in the world and
 * in its UN regional group, and the medians to read them against.
 */
export async function countryComparison({
	group,
	alpha3Codes,
	cache = datasetCache,
	now = Date.now
}: {
	group: IndicatorGroup;
	alpha3Codes: string[];
	cache?: DatasetCache;
	now?: () => number;
}): Promise<ComparedIndicator[]> {
	return Promise.all(
		indicatorsOfGroup(group).map(async (indicator) => {
			// one snapshot for the values, counts, medians and both standings
			const dataset = currentFigures({ dataset: await cache.dataset(indicator), now: now() });
			const values = Object.values(dataset).map(({ value }) => value);
			return {
				indicator,
				group,
				worldCount: values.length,
				worldMedian: median(values) ?? null,
				countries: alpha3Codes.map((code) => {
					const figure = dataset[code];
					const regionalGroup = regionalGroupOf.get(code);
					return {
						alpha3Code: code,
						value: figure?.value ?? null,
						year: figure?.year ?? null,
						world: standingIn({ dataset, alpha3Code: code }),
						regionalGroup,
						region: regionalGroup
							? standingIn({
									dataset,
									alpha3Code: code,
									members: (other) => regionalGroupOf.get(other) === regionalGroup
								})
							: undefined
					};
				})
			};
		})
	);
}
