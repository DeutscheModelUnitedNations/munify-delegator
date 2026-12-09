import { describe, expect, it } from 'vitest';
import { DOCUMENT_TIMELINE_DAYS, documentStatsOf } from './documentStats';

const now = new Date('2026-12-04T12:00:00Z');

describe('documentStatsOf', () => {
	it('counts the people asked per status and signatures per day', () => {
		const [contract] = documentStatsOf({
			documents: [{ id: 'd', title: 'Vertrag' }],
			entries: [
				{ documentId: 'd', status: 'COMPLETE' },
				{ documentId: 'd', status: 'OPEN' },
				{ documentId: 'd', status: 'NOT_REQUIRED' },
				{ documentId: 'other', status: 'OPEN' }
			],
			signedAt: [
				{ documentId: 'd', signedAt: new Date('2026-12-04T08:00:00Z') },
				{ documentId: 'd', signedAt: new Date('2026-12-03T23:30:00Z') },
				// older than the timeline
				{ documentId: 'd', signedAt: new Date('2026-01-01T08:00:00Z') }
			],
			now
		});
		expect(contract).toMatchObject({ asked: 2, complete: 1, open: 1, problem: 0 });
		expect(contract.timeline).toHaveLength(DOCUMENT_TIMELINE_DAYS);
		expect(contract.timeline.at(-1)).toEqual({ date: new Date('2026-12-04T00:00:00Z'), signed: 1 });
		expect(contract.timeline.at(-2)?.signed).toBe(1);
	});
});
