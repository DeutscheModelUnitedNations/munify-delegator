import { schemaBuilder } from '#api/rumble';
import { INDICATOR_GROUPS } from '#lib/countryStats/catalogue';
import { assertCanReadCountryIndicators } from './countryIndicatorPermissions';
import {
	countryComparison,
	countryComparisonArgsSchema,
	countryFigures,
	countryIndicatorsArgsSchema,
	type ComparedCountry,
	type ComparedIndicator,
	type CountryFigure
} from './countryIndicatorService';

/**
 * World Bank figures about a country for the country information delegates and supervisors see,
 * fetched by the server and cached (`countryIndicatorService.ts`). Which indicators there are is
 * the app's choice (`#lib/countryStats/catalogue`). `countryComparison` puts countries side by side
 * and in the world and their UN regional group (`docs/plans/country-comparison.md`).
 */

type Row = CountryFigure & { alpha3Code: string };

const CountryIndicatorRef = schemaBuilder.objectRef<Row>('CountryIndicator');
CountryIndicatorRef.implement({
	description: 'The most recent World Bank figure of one indicator for one country.',
	fields: (t) => ({
		id: t.id({ resolve: ({ alpha3Code, indicator }) => `${alpha3Code}.${indicator}` }),
		alpha3Code: t.string({ resolve: ({ alpha3Code }) => alpha3Code }),
		indicator: t.string({
			description: "The World Bank's indicator code, e.g. SP.POP.TOTL.",
			resolve: ({ indicator }) => indicator
		}),
		value: t.float({
			nullable: true,
			description: 'Null when the World Bank has no figure from the last ten years.',
			resolve: ({ value }) => value
		}),
		year: t.int({
			nullable: true,
			description: 'The year the value is for.',
			resolve: ({ year }) => year
		})
	})
});

schemaBuilder.queryFields((t) => ({
	countryIndicators: t.field({
		description:
			'The World Bank figures of the country information for a country (ISO alpha-3), in display order. Served from a cache: a figure is at most a week old, or older while the World Bank does not answer. INVALID_INPUT for a code that names no country.',
		type: [CountryIndicatorRef],
		args: { alpha3Code: t.arg.string({ required: true }) },
		validate: countryIndicatorsArgsSchema,
		resolve: async (_root, { alpha3Code }, ctx) => {
			assertCanReadCountryIndicators(ctx);
			const figures = await countryFigures({ alpha3Code });
			return figures.map((figure) => ({ ...figure, alpha3Code }));
		}
	})
}));

type ComparedCountryRow = ComparedCountry & { indicator: string };

const CountryStandingRef = schemaBuilder.objectRef<ComparedCountryRow>('CountryStanding');
CountryStandingRef.implement({
	description:
		"One country's figure of one indicator and where it stands. Rank 1 is the highest value; it says nothing about better or worse. Ranks count only countries with a figure from the last ten years.",
	fields: (t) => ({
		id: t.id({ resolve: ({ indicator, alpha3Code }) => `${indicator}.${alpha3Code}` }),
		alpha3Code: t.string({ resolve: ({ alpha3Code }) => alpha3Code }),
		value: t.float({ nullable: true, resolve: ({ value }) => value }),
		year: t.int({ nullable: true, resolve: ({ year }) => year }),
		worldRank: t.int({ nullable: true, resolve: ({ world }) => world?.rank ?? null }),
		regionalGroup: t.string({
			nullable: true,
			description: 'The UN regional group; null for a country that is no UN member state.',
			resolve: ({ regionalGroup }) => regionalGroup ?? null
		}),
		regionRank: t.int({ nullable: true, resolve: ({ region }) => region?.rank ?? null }),
		regionCount: t.int({ nullable: true, resolve: ({ region }) => region?.count ?? null }),
		regionMedian: t.float({ nullable: true, resolve: ({ region }) => region?.median ?? null })
	})
});

type ComparedIndicatorRow = ComparedIndicator & { queryKey: string };

const IndicatorGroupEnum = schemaBuilder.enumType('CountryIndicatorGroup', {
	description: 'A topic tab of comparing countries.',
	values: INDICATOR_GROUPS
});

const CountryComparisonIndicatorRef = schemaBuilder.objectRef<ComparedIndicatorRow>(
	'CountryComparisonIndicator'
);
CountryComparisonIndicatorRef.implement({
	description: 'One indicator of a topic group for the compared countries.',
	fields: (t) => ({
		// The countries are part of the record: the same indicator compared for other countries
		// is another record, so the client's cache keeps both
		id: t.id({ resolve: ({ indicator, queryKey }) => `${indicator}:${queryKey}` }),
		indicator: t.string({ resolve: ({ indicator }) => indicator }),
		group: t.field({ type: IndicatorGroupEnum, resolve: ({ group }) => group }),
		worldCount: t.int({
			description: 'How many countries have a figure from the last ten years.',
			resolve: ({ worldCount }) => worldCount
		}),
		worldMedian: t.float({ nullable: true, resolve: ({ worldMedian }) => worldMedian }),
		countries: t.field({
			type: [CountryStandingRef],
			description: 'The compared countries, in the order asked for.',
			resolve: ({ indicator, countries }) => countries.map((country) => ({ ...country, indicator }))
		})
	})
});

schemaBuilder.queryFields((t) => ({
	countryComparison: t.field({
		description:
			"Every indicator of a topic group (governance, economy, society, climateSecurity) for the given countries (ISO alpha-3, at most 200): each country's figure, its rank in the world and in its UN regional group, and the medians. Public data, served from a cache. INVALID_INPUT for an unknown group or code.",
		type: [CountryComparisonIndicatorRef],
		args: {
			group: t.arg({ type: IndicatorGroupEnum, required: true }),
			alpha3Codes: t.arg.stringList({ required: true })
		},
		validate: countryComparisonArgsSchema,
		resolve: async (_root, { group, alpha3Codes }, ctx) => {
			assertCanReadCountryIndicators(ctx);
			const indicators = await countryComparison({ group, alpha3Codes });
			const queryKey = alpha3Codes.join(',');
			return indicators.map((indicator) => ({ ...indicator, queryKey }));
		}
	})
}));
