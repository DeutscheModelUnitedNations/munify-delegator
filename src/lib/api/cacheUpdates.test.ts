import { describe, expect, it, vi } from 'vitest';
import { buildSchema, introspectionFromSchema } from 'graphql';
import type { Cache, FieldInfo } from '@urql/exchange-graphcache';
import { liveQueryUpdates, staleQueryInvalidations } from './cacheUpdates';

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

describe('liveQueryUpdates', () => {
	const schema = introspectionFromSchema(
		buildSchema(`
			type Committee { id: ID! }
			type GuideView { preview: Boolean! }
			type Query { committees: [Committee!]!, myGuide(conferenceId: ID!): GuideView }
			type Subscription { committees: [Committee!]!, myGuide(conferenceId: ID!): GuideView }
		`)
	);
	const updaters = liveQueryUpdates(schema).Subscription ?? {};

	/** The cache methods the updaters use; entities with an `id` have a key. */
	function fakeLinkCache() {
		const link = vi.fn();
		const invalidate = vi.fn();
		const cache: Pick<Cache, 'link' | 'invalidate' | 'keyOfEntity'> = {
			link,
			invalidate,
			keyOfEntity: (entity) =>
				typeof entity === 'object' && entity !== null && typeof entity.id === 'string'
					? `X:${entity.id}`
					: null
		};
		// TYPE-SAFETY-EXCEPTION: the updaters only call the three methods the fake implements
		return { cache: cache as Cache, link, invalidate };
	}

	it('links a list of rows to the query field of the same name', () => {
		const { cache, link } = fakeLinkCache();
		const rows = [{ __typename: 'Committee', id: 'c1' }];
		updaters.committees?.({ committees: rows }, {}, cache, {} as never);
		expect(link).toHaveBeenCalledWith('Query', 'committees', {}, rows);
	});

	it('leaves a keyless view alone: invalidating it raced queries in flight (#591)', () => {
		const { cache, link, invalidate } = fakeLinkCache();
		const args = { conferenceId: 'c' };
		updaters.myGuide?.(
			{ myGuide: { __typename: 'GuideView', preview: false } },
			args,
			cache,
			{} as never
		);
		expect(link).not.toHaveBeenCalled();
		expect(invalidate).not.toHaveBeenCalled();
	});
});
