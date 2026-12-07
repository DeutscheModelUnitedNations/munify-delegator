import { describe, expect, it, vi } from 'vitest';
import type { Cache, FieldInfo } from '@urql/exchange-graphcache';
import { createRequest, makeOperation, type RequestPolicy } from '@urql/core';
import { freshOnOpenPolicy, staleQueryInvalidations } from './cacheUpdates';

/** Just the two cache methods the invalidations use. */
function fakeCache(fields: Pick<FieldInfo, 'fieldName' | 'arguments'>[]) {
	const invalidate = vi.fn();
	const cache: Pick<Cache, 'inspectFields' | 'invalidate'> = {
		inspectFields: () => fields.map((field) => ({ ...field, fieldKey: field.fieldName })),
		invalidate
	};
	return { cache, invalidate };
}

describe('staleQueryInvalidations', () => {
	it('drops the cached next paper after a review, so the next one is asked for again', () => {
		const { cache, invalidate } = fakeCache([
			{ fieldName: 'findNextPaperToReview', arguments: { agendaItemId: 'a1' } },
			{ fieldName: 'paper', arguments: { id: 'p1' } }
		]);
		const updater = staleQueryInvalidations ? staleQueryInvalidations.createPaperReview : undefined;
		if (!updater) throw new Error('createPaperReview invalidates nothing');
		// TYPE-SAFETY-EXCEPTION: the updater only calls the two methods the fake implements
		updater({}, {}, cache as Cache, {} as never);

		expect(invalidate).toHaveBeenCalledTimes(1);
		expect(invalidate).toHaveBeenCalledWith('Query', 'findNextPaperToReview', {
			agendaItemId: 'a1'
		});
	});
});

describe('freshOnOpenPolicy', () => {
	const operation = ({
		query,
		requestPolicy,
		kind = 'query'
	}: {
		query: string;
		requestPolicy: RequestPolicy;
		kind?: 'query' | 'subscription';
	}) =>
		makeOperation(kind, createRequest(query, { paperId: 'p' }), {
			url: '/api/graphql',
			requestPolicy
		});
	const draft =
		'query myPaperReviewDraft($paperId: ID!) { myPaperReviewDraft(paperId: $paperId) { id } }';

	it('asks the network for a review draft instead of the cache', () => {
		const result = freshOnOpenPolicy(
			operation({ query: draft, requestPolicy: 'cache-and-network' })
		);
		expect(result.context.requestPolicy).toBe('network-only');
	});

	it("leaves graphcache's cache-first re-reads alone", () => {
		const result = freshOnOpenPolicy(operation({ query: draft, requestPolicy: 'cache-first' }));
		expect(result.context.requestPolicy).toBe('cache-first');
	});

	it('leaves other queries and subscriptions alone', () => {
		const other = freshOnOpenPolicy(
			operation({
				query: 'query committees { committees { id } }',
				requestPolicy: 'cache-and-network'
			})
		);
		expect(other.context.requestPolicy).toBe('cache-and-network');
		const subscription = freshOnOpenPolicy(
			operation({
				query: draft.replace('query', 'subscription'),
				requestPolicy: 'cache-and-network',
				kind: 'subscription'
			})
		);
		expect(subscription.context.requestPolicy).toBe('cache-and-network');
	});
});
