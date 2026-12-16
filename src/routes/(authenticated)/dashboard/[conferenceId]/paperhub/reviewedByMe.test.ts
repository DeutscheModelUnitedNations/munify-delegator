import { describe, expect, it } from 'vitest';
import { reviewedByMeRows } from './reviewedByMe';

describe('reviewedByMeRows', () => {
	const papers = new Map([
		['a', { title: 'A' }],
		['b', { title: 'B' }],
		['c', { title: 'C' }]
	]);

	it('splits by whether a paper waits for a follow-up review, keeping the order', () => {
		const reviewed = [
			{ paperId: 'b', waitingSince: '2026-11-02T00:00:00.000Z' },
			{ paperId: 'a', waitingSince: null },
			{ paperId: 'c', waitingSince: new Date('2026-11-01') },
			{ paperId: 'x', waitingSince: null }
		];
		const { waiting, others } = reviewedByMeRows({ reviewed, papers });
		expect(waiting.map((row) => row.paper.title)).toEqual(['B', 'C']);
		expect(others.map((row) => row.paper.title)).toEqual(['A']);
	});

	it('leaves out papers that are not loaded', () => {
		const { waiting, others } = reviewedByMeRows({
			reviewed: [{ paperId: 'x', waitingSince: null }],
			papers
		});
		expect([...waiting, ...others]).toEqual([]);
	});
});
