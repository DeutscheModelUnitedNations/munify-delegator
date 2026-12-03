import { describe, expect, it, vi } from 'vitest';
import type { Cache, FieldInfo } from '@urql/exchange-graphcache';
import { staleQueryInvalidations } from './cacheUpdates';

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
