import type { Cache, Data, Link, UpdatesConfig } from '@urql/exchange-graphcache';
import { makeOperation, type Operation } from '@urql/core';
import { Kind, type IntrospectionQuery } from 'graphql';

type IntrospectionType = IntrospectionQuery['__schema']['types'][number];

function fieldNamesOf({
	schema,
	typeName
}: {
	schema: IntrospectionQuery;
	typeName: string | undefined;
}): string[] {
	const type: IntrospectionType | undefined = schema.__schema.types.find(
		(candidate) => candidate.name === typeName
	);
	return type?.kind === 'OBJECT' ? type.fields.map((field) => field.name) : [];
}

function isData(value: unknown): value is Data {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A subscription's field value as a graphcache link: entities, lists of them, or null. */
function toLink(value: unknown): Link<Data> | undefined {
	if (value === null) return null;
	if (Array.isArray(value)) {
		const items = value.map(toLink);
		return items.every(isLinked) ? items : undefined;
	}
	return isData(value) ? value : undefined;
}

function isLinked(item: Link<Data> | undefined): item is Link<Data> {
	return item !== undefined;
}

/** Whether graphcache can link the value: null, or entities it can key (every one of a list). */
function isKeyed({ link, cache }: { link: Link<Data>; cache: Cache }): boolean {
	if (link === null) return true;
	if (Array.isArray(link)) return link.every((item) => isKeyed({ link: item, cache }));
	return cache.keyOfEntity(link) !== null;
}

/**
 * Graphcache's `updates`: every subscription result is also written to the query field of the same
 * name and arguments.
 *
 * A live query is the query merged with the subscription of the same name (rumble generates both).
 * Graphcache keeps the two apart, as `Query.committees(...)` and `Subscription.committees(...)`, so
 * a subscription result that adds or drops a row updates only the subscription's list. The entity
 * records they share change, graphcache re-reads the query from its stale list and emits that, and
 * whichever arrives last wins: a created row flickers in and vanishes, a removed one never goes.
 * Changes to existing rows were never affected, since those live in the shared entity records.
 *
 * Only keyed entities can be linked: `cache.link` turns an object without a key (a computed view
 * like `GuideView`, stored embedded) into null, and the query field read null from then on - the
 * guide showed "not yet available" on the next page until a reload. Such a query field is left
 * alone: the live query showing it gets the subscription's result itself, and one mounting later
 * asks the network (`cache-and-network`). Invalidating it instead raced its queries in flight:
 * graphcache answered one with `data: null`, urql kept that as the query's last result and handed
 * it to the next reader mounting, and the guide lost its sidebar while paging (#591).
 */
export function liveQueryUpdates(schema: IntrospectionQuery): UpdatesConfig {
	const queryType = schema.__schema.queryType?.name;
	const subscriptionType = schema.__schema.subscriptionType?.name;
	if (!queryType || !subscriptionType) return {};

	const queryFields = new Set(fieldNamesOf({ schema, typeName: queryType }));
	const updaters: NonNullable<UpdatesConfig['Subscription']> = {};
	for (const fieldName of fieldNamesOf({ schema, typeName: subscriptionType })) {
		if (!queryFields.has(fieldName)) continue;
		updaters[fieldName] = (result, args, cache) => {
			const link = toLink(result[fieldName]);
			if (link !== undefined && isKeyed({ link, cache })) {
				cache.link(queryType, fieldName, args, link);
			}
		};
	}
	return { Subscription: updaters };
}

/**
 * Query fields that no live query keeps fresh, and the mutations that change what they answer.
 * rumble's `client.query` resolves with the first result urql hands it, which under
 * `cache-and-network` is the cached one: the sighting asking for its deck again after a review
 * got the deck from before it, and every card it had recoloured turned grey again.
 */
const staleAfter: Record<string, string[]> = {
	upsertAssignmentReview: ['sightingDeck', 'sightingEntries'],
	// "next paper" after a review: else the second review jumps to the paper the first one found
	createPaperReview: ['findNextPaperToReview']
};

/** Graphcache's `updates.Mutation`: drops the cached answers a mutation made stale (`staleAfter`). */
export const staleQueryInvalidations: NonNullable<UpdatesConfig['Mutation']> = Object.fromEntries(
	Object.entries(staleAfter).map(([mutation, queryFields]) => [
		mutation,
		(_result, _args, cache) => {
			for (const field of cache.inspectFields('Query')) {
				if (queryFields.includes(field.fieldName)) {
					cache.invalidate('Query', field.fieldName, field.arguments ?? undefined);
				}
			}
		}
	])
);

/**
 * Query fields whose cached answer must not open a page: something outside this browser changes
 * them (an AI assistant writing a review draft over MCP) and no live query this page had open
 * caught it. rumble's `client.query` and a live query's first read resolve with the first result,
 * which under `cache-and-network` is the cached one - a paper opened before the draft existed
 * showed no draft until a reload, since a `null` live result never updates.
 */
const freshOnOpen = new Set(['myPaperReviewDraft']);

/** The top-level field an operation asks for. */
function rootFieldOf(operation: Operation): string | undefined {
	const definition = operation.query.definitions[0];
	if (definition?.kind !== Kind.OPERATION_DEFINITION) return undefined;
	const selection = definition.selectionSet.selections[0];
	return selection?.kind === Kind.FIELD ? selection.name.value : undefined;
}

/**
 * Asks the network instead of the cache for the `freshOnOpen` fields. Only the default policy is
 * changed: graphcache re-reads an operation after a cache write as `cache-first`, and those stay.
 */
export function freshOnOpenPolicy(operation: Operation): Operation {
	const field = rootFieldOf(operation);
	if (
		operation.kind !== 'query' ||
		operation.context.requestPolicy !== 'cache-and-network' ||
		!field ||
		!freshOnOpen.has(field)
	) {
		return operation;
	}
	return makeOperation(operation.kind, operation, {
		...operation.context,
		requestPolicy: 'network-only'
	});
}
