import { describe, expect, it, vi } from 'vitest';

vi.mock('#api/db/db', () => ({ db: {}, schema: {} }));

const { inProgress, toFullHour } = await import('./reviewDraftsInProgress');

const draft = (overrides: Partial<Parameters<typeof inProgress>[0]['drafts'][number]> = {}) => ({
	paperId: 'p1',
	reviewerId: 'other',
	reviewerGivenName: 'Anna',
	reviewerFamilyName: 'Muster',
	paperVersionId: 'v2',
	latestVersionId: 'v2',
	startedAt: new Date('2026-12-10T09:47:12.345Z'),
	updatedAt: new Date('2026-12-10T11:03:59.999Z'),
	...overrides
});

describe('toFullHour', () => {
	it('cuts a time to its full hour', () => {
		expect(toFullHour(new Date('2026-12-10T09:59:59.999Z'))).toEqual(
			new Date('2026-12-10T09:00:00.000Z')
		);
		expect(toFullHour(new Date('2026-12-10T10:00:00.000Z'))).toEqual(
			new Date('2026-12-10T10:00:00.000Z')
		);
	});
});

describe('inProgress', () => {
	it('answers who and since when, to the hour, and nothing about the draft itself', () => {
		const [shown] = inProgress({ drafts: [draft()], callerId: 'me' });
		expect(shown).toEqual({
			paperId: 'p1',
			reviewerId: 'other',
			reviewerGivenName: 'Anna',
			reviewerFamilyName: 'Muster',
			startedAt: new Date('2026-12-10T09:00:00.000Z'),
			lastChangedAt: new Date('2026-12-10T11:00:00.000Z')
		});
	});

	it('leaves out the caller’s own draft and drafts of an older version', () => {
		expect(
			inProgress({
				drafts: [
					draft({ reviewerId: 'me' }),
					draft({ paperVersionId: 'v1' }),
					draft({ latestVersionId: null })
				],
				callerId: 'me'
			})
		).toEqual([]);
	});

	it('looks the same for a draft written once and one saved again within the hour', () => {
		const once = draft({
			startedAt: new Date('2026-12-10T09:10:00.000Z'),
			updatedAt: new Date('2026-12-10T09:10:00.000Z')
		});
		const saved = draft({
			startedAt: new Date('2026-12-10T09:05:00.000Z'),
			updatedAt: new Date('2026-12-10T09:55:00.000Z')
		});
		expect(inProgress({ drafts: [once], callerId: 'me' })).toEqual(
			inProgress({ drafts: [saved], callerId: 'me' })
		);
	});

	it('lists the earliest started first', () => {
		const later = draft({ reviewerId: 'b', startedAt: new Date('2026-12-10T12:00:00.000Z') });
		const earlier = draft({ reviewerId: 'a', startedAt: new Date('2026-12-09T12:00:00.000Z') });
		expect(
			inProgress({ drafts: [later, earlier], callerId: 'me' }).map((d) => d.reviewerId)
		).toEqual(['a', 'b']);
	});
});
