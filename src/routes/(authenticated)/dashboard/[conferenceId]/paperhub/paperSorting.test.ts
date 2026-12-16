import { describe, expect, test } from 'vitest';
import {
	createPaperSortState,
	lastSubmittedAt,
	paperHasReviews,
	reviewProgress,
	sortPapers,
	sortPapersForReview,
	type ReviewOrderPaper,
	type SortablePaper
} from './paperSorting';

type Paper = SortablePaper & { name: string };

function paper(name: string, overrides: Partial<SortablePaper> = {}): Paper {
	return {
		name,
		type: 'POSITION_PAPER',
		status: 'DRAFT',
		createdAt: null,
		updatedAt: null,
		firstSubmittedAt: null,
		delegation: { assignedRole: null },
		...overrides
	};
}

const names = (papers: Paper[]) => papers.map((p) => p.name);

describe('sortPapers', () => {
	const germany = paper('germany', {
		type: 'WORKING_PAPER',
		status: 'SUBMITTED',
		createdAt: new Date('2026-01-03'),
		updatedAt: new Date('2026-02-01'),
		firstSubmittedAt: new Date('2026-01-05'),
		delegation: { assignedRole: { kind: 'NATION', name: null, nation: { alpha3Code: 'DEU' } } }
	});
	const amnesty = paper('amnesty', {
		type: 'INTRODUCTION_PAPER',
		status: 'ACCEPTED',
		createdAt: new Date('2026-01-01'),
		updatedAt: new Date('2026-03-01'),
		delegation: { assignedRole: { kind: 'NON_STATE_ACTOR', name: 'Amnesty', nation: null } }
	});
	const nobody = paper('nobody', {
		createdAt: new Date('2026-01-02')
	});
	const papers = [germany, amnesty, nobody];

	test('keeps the original order without a config, in a copy', () => {
		const result = sortPapers({ papers, config: null });
		expect(names(result)).toEqual(['germany', 'amnesty', 'nobody']);
		expect(result).not.toBe(papers);
	});

	test('sorts by nation code, falling back to the non-state actor name, then empty', () => {
		expect(names(sortPapers({ papers, config: { key: 'country', direction: 'asc' } }))).toEqual([
			'nobody',
			'amnesty',
			'germany'
		]);
		expect(names(sortPapers({ papers, config: { key: 'country', direction: 'desc' } }))).toEqual([
			'germany',
			'amnesty',
			'nobody'
		]);
	});

	test('sorts by type and by status', () => {
		expect(names(sortPapers({ papers, config: { key: 'type', direction: 'asc' } }))).toEqual([
			'amnesty',
			'nobody',
			'germany'
		]);
		expect(names(sortPapers({ papers, config: { key: 'status', direction: 'desc' } }))).toEqual([
			'germany',
			'nobody',
			'amnesty'
		]);
	});

	test('sorts by dates, with missing dates first when ascending', () => {
		expect(names(sortPapers({ papers, config: { key: 'createdAt', direction: 'asc' } }))).toEqual([
			'amnesty',
			'nobody',
			'germany'
		]);
		expect(names(sortPapers({ papers, config: { key: 'updatedAt', direction: 'asc' } }))).toEqual([
			'nobody',
			'germany',
			'amnesty'
		]);
		expect(
			names(sortPapers({ papers, config: { key: 'firstSubmittedAt', direction: 'desc' } }))
		).toEqual(['germany', 'amnesty', 'nobody']);
	});

	test('keeps equal papers in their order', () => {
		const a = paper('a');
		const b = paper('b');
		expect(
			names(sortPapers({ papers: [a, b], config: { key: 'status', direction: 'asc' } }))
		).toEqual(['a', 'b']);
	});
});

describe('lastSubmittedAt', () => {
	const version = (
		createdAt: string,
		status: ReviewOrderPaper['status'],
		editedByTeam = false
	) => ({ createdAt: new Date(createdAt), status, editedByTeam });

	test('is the newest version the author handed in, reviewed or not', () => {
		expect(
			lastSubmittedAt({
				status: 'REVISED',
				firstSubmittedAt: new Date('2026-01-01'),
				versions: [version('2026-01-01', 'CHANGES_REQUESTED'), version('2026-01-10', 'REVISED')]
			})
		).toEqual(new Date('2026-01-10'));
	});

	test("skips drafts and the team's edits", () => {
		expect(
			lastSubmittedAt({
				status: 'SUBMITTED',
				firstSubmittedAt: new Date('2026-01-01'),
				versions: [
					version('2026-01-05', 'SUBMITTED'),
					version('2026-01-07', 'SUBMITTED', true),
					version('2026-01-09', 'DRAFT')
				]
			})
		).toEqual(new Date('2026-01-05'));
	});

	test('falls back to the first submission without a version of the author', () => {
		const firstSubmittedAt = new Date('2026-01-01');
		expect(lastSubmittedAt({ status: 'SUBMITTED', firstSubmittedAt, versions: [] })).toBe(
			firstSubmittedAt
		);
	});
});

describe('sortPapersForReview', () => {
	const reviewPaper = (name: string, status: ReviewOrderPaper['status'], submitted: string) => ({
		name,
		status,
		firstSubmittedAt: new Date(submitted),
		versions: [{ createdAt: new Date(submitted), status, editedByTeam: false }]
	});

	test('orders submitted, revised, changes requested, accepted, each oldest submission first', () => {
		const papers = [
			reviewPaper('accepted', 'ACCEPTED', '2026-01-01'),
			reviewPaper('changes', 'CHANGES_REQUESTED', '2026-01-01'),
			reviewPaper('submitted-new', 'SUBMITTED', '2026-01-09'),
			reviewPaper('revised', 'REVISED', '2026-01-02'),
			reviewPaper('submitted-old', 'SUBMITTED', '2026-01-03')
		];
		expect(sortPapersForReview(papers).map((p) => p.name)).toEqual([
			'submitted-old',
			'submitted-new',
			'revised',
			'changes',
			'accepted'
		]);
	});

	test('sorts a copy', () => {
		const papers = [
			reviewPaper('b', 'ACCEPTED', '2026-01-01'),
			reviewPaper('a', 'SUBMITTED', '2026-01-01')
		];
		expect(sortPapersForReview(papers)).not.toBe(papers);
		expect(papers.map((p) => p.name)).toEqual(['b', 'a']);
	});
});

describe('paperHasReviews', () => {
	test('is true once any version has a review', () => {
		expect(paperHasReviews({ versions: [{ reviews: [] }, { reviews: [{ id: 'r' }] }] })).toBe(true);
		expect(paperHasReviews({ versions: [{ reviews: [] }] })).toBe(false);
		expect(paperHasReviews({ versions: [] })).toBe(false);
	});
});

describe('PaperSortState', () => {
	test('sorts ascending first, flips on the same column and resets on another', () => {
		const state = createPaperSortState();
		expect(state.get('g')).toBeNull();
		state.toggle({ groupId: 'g', key: 'type' });
		expect(state.get('g')).toEqual({ key: 'type', direction: 'asc' });
		state.toggle({ groupId: 'g', key: 'type' });
		expect(state.get('g')).toEqual({ key: 'type', direction: 'desc' });
		state.toggle({ groupId: 'g', key: 'type' });
		expect(state.get('g')).toEqual({ key: 'type', direction: 'asc' });
		state.toggle({ groupId: 'g', key: 'status' });
		expect(state.get('g')).toEqual({ key: 'status', direction: 'asc' });
		expect(state.get('other')).toBeNull();
	});
});

describe('reviewProgress', () => {
	const reviewed = { id: 'r1' };
	test('counts reviewed papers among those the statistics count', () => {
		expect(
			reviewProgress([
				{ status: 'SUBMITTED', versions: [{ reviews: [] }] },
				{ status: 'NOT_REVIEWED', versions: [{ reviews: [reviewed] }] }
			])
		).toBe(0);
		expect(
			reviewProgress([
				{ status: 'SUBMITTED', versions: [{ reviews: [] }] },
				{ status: 'ACCEPTED', versions: [{ reviews: [reviewed] }] }
			])
		).toBe(50);
	});
	test('is 0 without papers to count', () => {
		expect(reviewProgress([])).toBe(0);
		expect(reviewProgress([{ status: 'NOT_REVIEWED', versions: [{ reviews: [reviewed] }] }])).toBe(
			0
		);
	});
});
