import { getNamedType, isObjectType, type GraphQLObjectType, type GraphQLSchema } from 'graphql';
import { z } from 'zod';
import { classifyField } from './classification';

/**
 * `conference_statistics`: the team's statistics dashboard (`getConferenceStatistics`) by blocks.
 * The query is built from the schema: every field of a block the classification does not redact,
 * so a new figure on the dashboard reaches assistants without a change here, and what is redacted
 * is not even asked for. Counts by gender and diet come back masked (`<5`) like any aggregate.
 */

/** The dashboard's blocks, as assistants ask for them, and the fields of `StatisticsResult` in each. */
export const STATISTICS_BLOCKS = {
	overview: [
		'refreshedAt',
		'countdowns',
		'registered',
		'roleBased',
		'supervisorStats',
		'waitingList'
	],
	timeline: ['registrationTimeline'],
	seats: ['seats', 'committeeFillRates', 'rolePopularity', 'roleWishes'],
	people: ['age', 'nationalityDistribution', 'schoolStats'],
	dietAndGender: ['diet', 'gender'],
	formalities: ['postalPaymentProgress', 'paymentTransfers'],
	papers: ['paperStats'],
	messages: ['messages']
} as const satisfies Record<string, readonly string[]>;

type StatisticsBlock = keyof typeof STATISTICS_BLOCKS;

export const STATISTICS_BLOCK_NAMES = Object.keys(STATISTICS_BLOCKS) as [
	StatisticsBlock,
	...StatisticsBlock[]
];

const STATISTICS_FILTERS = [
	'ALL',
	'APPLIED',
	'NOT_APPLIED',
	'APPLIED_WITH_ROLE',
	'APPLIED_WITHOUT_ROLE'
] as const;

export const statisticsInputSchema = z.object({
	blocks: z
		.array(z.enum(STATISTICS_BLOCK_NAMES))
		.min(1)
		.default(['overview'])
		.describe(
			'Which parts of the dashboard: overview (countdowns, registrations, roles, supervisors, waiting list), timeline (registrations per day), seats (seats on offer by kind of role, committee fill rates, role popularity and wishes), people (age, countries, schools), dietAndGender (counts, small groups masked), formalities (postal documents, payments, transfers on their way), papers, messages (what participants wrote: per kind and inbox, per committee with 1–4 withheld, per day and hour, reach, team answer times, who wrote to whom between committees; never texts or authors).'
		),
	filter: z
		.enum(STATISTICS_FILTERS)
		.default('ALL')
		.describe(
			'Which registrations the blocks that follow the filter count (applied, with a role, …); the formalities, papers, messages, waiting list and fill rates ignore it.'
		)
});

/** The query field of the postal documents, which the formalities block asks for too. */
const SHIPMENTS_FIELD = 'getPostalShipmentStatistics';

/** How deep a block's selection goes; the dashboard's types are shallow. */
const MAX_DEPTH = 4;

/**
 * The selection of every field of `type` an assistant may read, nested objects included. Fields
 * with required arguments and redacted ones are left out; an object left without fields is too.
 */
function readableSelection({
	type,
	depth = 0
}: {
	type: GraphQLObjectType;
	depth?: number;
}): string | undefined {
	const parts = Object.values(type.getFields()).flatMap((field) => {
		if (
			field.args.some((arg) => arg.type.toString().endsWith('!') && arg.defaultValue === undefined)
		)
			return [];
		const named = getNamedType(field.type);
		// Like the redaction (`redact.ts`): objects are walked, only leaves are classified
		if (!isObjectType(named)) {
			return classifyField({ typeName: type.name, fieldName: field.name }) === 'redacted'
				? []
				: [field.name];
		}
		if (depth >= MAX_DEPTH) return [];
		const nested = readableSelection({ type: named, depth: depth + 1 });
		return nested ? [`${field.name} ${nested}`] : [];
	});
	return parts.length > 0 ? `{ ${parts.join(' ')} }` : undefined;
}

/** The statistics query for `blocks`, built from the schema. */
export function statisticsQuery({
	schema,
	blocks
}: {
	schema: GraphQLSchema;
	blocks: readonly StatisticsBlock[];
}) {
	const result = schema.getType('StatisticsResult');
	if (!isObjectType(result)) throw new Error('The schema has no StatisticsResult.');
	const fields = result.getFields();
	const wanted = new Set(blocks.flatMap((block) => STATISTICS_BLOCKS[block]));
	const selections = [...wanted].flatMap((name) => {
		const field = fields[name];
		if (!field) return [];
		const named = getNamedType(field.type);
		if (!isObjectType(named)) {
			return classifyField({ typeName: 'StatisticsResult', fieldName: name }) === 'redacted'
				? []
				: [name];
		}
		const nested = readableSelection({ type: named });
		return nested ? [`${name} ${nested}`] : [];
	});
	// The postal documents are a query field of their own, read from the tables (`statistics.ts`)
	const shipments = schema.getQueryType()?.getFields()[SHIPMENTS_FIELD];
	const shipmentsType = shipments && getNamedType(shipments.type);
	const shipmentFigures =
		blocks.includes('formalities') && isObjectType(shipmentsType)
			? readableSelection({ type: shipmentsType })
			: undefined;
	return `query McpStatistics($conferenceId: ID!, $filter: StatsFilter) {
	getConferenceStatistics(conferenceId: $conferenceId, filter: $filter) { ${selections.join(' ')} }
	${shipmentFigures ? `${SHIPMENTS_FIELD}(conferenceId: $conferenceId) ${shipmentFigures}` : ''}
}`;
}
