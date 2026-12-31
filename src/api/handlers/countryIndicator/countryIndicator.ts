import { validated } from '#api/services/argSchemas';
import { queryField, enumType, objectType } from '#api/rumble';
import { INDICATOR_GROUPS } from '#lib/countryStats/catalogue';
import { assertCanReadCountryIndicators } from './countryIndicatorPermissions';
import {
	countryComparison,
	countryComparisonArgsSchema,
	countryFigures,
	countryIndicatorsArgsSchema,
	type ComparedCountry,
	type ComparedIndicator
} from './countryIndicatorService';

/**
 * World Bank figures about a country for the country information delegates and supervisors see,
 * fetched by the server and cached (`countryIndicatorService.ts`). Which indicators there are is
 * the app's choice (`#lib/countryStats/catalogue`). `countryComparison` puts countries side by side
 * and in the world and their UN regional group (`docs/plans/country-comparison.md`).
 */

const CountryIndicatorRef = objectType('CountryIndicator', {
	description: 'The most recent World Bank figure of one indicator for one country.',
	fields: {
		id: 'ID',
		alpha3Code: 'String',
		indicator: {
			type: 'String',
			description: "The World Bank's indicator code, e.g. SP.POP.TOTL."
		},
		value: {
			type: 'Float',
			nullable: true,
			description: 'Null when the World Bank has no figure from the last ten years.'
		},
		year: {
			type: 'Int',
			nullable: true,
			description: 'The year the value is for.'
		}
	}
});

queryField('countryIndicators', {
	description:
		'The World Bank figures of the country information for a country (ISO alpha-3), in display order. Served from a cache: a figure is at most a week old, or older while the World Bank does not answer. INVALID_INPUT for a code that names no country.',
	type: [CountryIndicatorRef],
	args: { alpha3Code: 'String' },
	resolve: async ({ args: sent, context: ctx }) => {
		const { alpha3Code } = validated({ args: sent, whole: countryIndicatorsArgsSchema });
		assertCanReadCountryIndicators(ctx);
		const figures = await countryFigures({ alpha3Code });
		return figures.map((figure) => ({
			...figure,
			id: `${alpha3Code}.${figure.indicator}`,
			alpha3Code
		}));
	}
});

const CountryStandingRef = objectType('CountryStanding', {
	description:
		"One country's figure of one indicator and where it stands. Rank 1 is the highest value; it says nothing about better or worse. Ranks count only countries with a figure from the last ten years.",
	fields: {
		id: 'ID',
		alpha3Code: 'String',
		value: { type: 'Float', nullable: true },
		year: { type: 'Int', nullable: true },
		worldRank: {
			type: 'Int',
			nullable: true
		},
		regionalGroup: {
			type: 'String',
			nullable: true,
			description: 'The UN regional group; null for a country that is no UN member state.'
		},
		regionRank: {
			type: 'Int',
			nullable: true
		},
		regionCount: {
			type: 'Int',
			nullable: true
		},
		regionMedian: {
			type: 'Float',
			nullable: true
		}
	}
});

const IndicatorGroupEnum = enumType('CountryIndicatorGroup', {
	description: 'A topic tab of comparing countries.',
	values: INDICATOR_GROUPS
});

const CountryComparisonIndicatorRef = objectType('CountryComparisonIndicator', {
	description: 'One indicator of a topic group for the compared countries.',
	fields: {
		id: 'ID',
		indicator: 'String',
		group: IndicatorGroupEnum,
		worldCount: {
			type: 'Int',
			description: 'How many countries have a figure from the last ten years.'
		},
		worldMedian: {
			type: 'Float',
			nullable: true
		},
		countries: {
			type: [CountryStandingRef],
			description: 'The compared countries, in the order asked for.'
		}
	}
});

/** The median of a country's region and its place there. */
const regionAnswer = (region: ComparedCountry['region']) => ({
	regionRank: region?.rank ?? null,
	regionCount: region?.count ?? null,
	regionMedian: region?.median ?? null
});

/** A compared country's figure of one indicator, with its place in the world and its region. */
function standingAnswer({ country, indicator }: { country: ComparedCountry; indicator: string }) {
	const { alpha3Code, value, year, world, region, regionalGroup } = country;
	return {
		id: `${indicator}.${alpha3Code}`,
		alpha3Code,
		value,
		year,
		worldRank: world?.rank ?? null,
		regionalGroup: regionalGroup ?? null,
		...regionAnswer(region)
	};
}

/**
 * The compared countries are part of the record's id: the same indicator compared for other
 * countries is another record, so the client's cache keeps both.
 */
function indicatorAnswer({
	compared,
	queryKey
}: {
	compared: ComparedIndicator;
	queryKey: string;
}) {
	const { indicator, countries, ...rest } = compared;
	return {
		...rest,
		id: `${indicator}:${queryKey}`,
		indicator,
		countries: countries.map((country) => standingAnswer({ country, indicator }))
	};
}

queryField('countryComparison', {
	description:
		"Every indicator of a topic group (governance, economy, society, climateSecurity) for the given countries (ISO alpha-3, at most 200): each country's figure, its rank in the world and in its UN regional group, and the medians. Public data, served from a cache. INVALID_INPUT for an unknown group or code.",
	type: [CountryComparisonIndicatorRef],
	args: { group: IndicatorGroupEnum, alpha3Codes: ['String'] },
	resolve: async ({ args: sent, context: ctx }) => {
		const { group, alpha3Codes } = validated({ args: sent, whole: countryComparisonArgsSchema });
		assertCanReadCountryIndicators(ctx);
		const indicators = await countryComparison({ group, alpha3Codes });
		const queryKey = alpha3Codes.join(',');
		return indicators.map((compared) => indicatorAnswer({ compared, queryKey }));
	}
});
