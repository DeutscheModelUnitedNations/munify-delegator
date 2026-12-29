import type { UpdatesConfig } from '@urql/exchange-graphcache';
import { makeOperation, type Operation } from '@urql/core';
import { Kind } from 'graphql';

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
