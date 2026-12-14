import { describe, expect, test } from 'vitest';
import { duplicateCandidates, keptDuplicate } from './noReviewCandidates';

const paper = (
	id: string,
	status: 'DRAFT' | 'SUBMITTED' | 'ACCEPTED' | 'NOT_REVIEWED' = 'SUBMITTED'
) => ({
	id,
	type: 'POSITION_PAPER' as const,
	status,
	agendaItem: { title: 'Klimaschutz' },
	firstSubmittedAt:
		id === 'b' ? new Date('2026-03-04T12:00:00Z') : new Date('2026-05-06T12:00:00Z'),
	versions: [{ version: 1 }, { version: 3 }]
});

describe('duplicateCandidates', () => {
	test('offers the delegation’s other papers handed in, not the paper itself nor ones sent back', () => {
		const candidates = duplicateCandidates({
			paperId: 'a',
			papers: [paper('a'), paper('b', 'ACCEPTED'), paper('c', 'DRAFT'), paper('d', 'NOT_REVIEWED')]
		});
		expect(candidates.map((candidate) => candidate.id)).toEqual(['b']);
	});

	test('names type, agenda item, status and latest version', () => {
		const [candidate] = duplicateCandidates({ paperId: 'a', papers: [paper('b')] });
		expect(candidate?.label).toContain('Klimaschutz');
		expect(candidate?.label).toContain('3');
	});

	test('tells papers apart that read alike by when they were handed in, ', () => {
		const candidates = duplicateCandidates({
			paperId: 'a',
			papers: [paper('b'), paper('e')]
		});
		expect(new Set(candidates.map((candidate) => candidate.label)).size).toBe(2);
	});
});

describe('keptDuplicate', () => {
	const candidates = [{ id: 'p2', label: 'Positionspapier' }];
	test('keeps a duplicate that still qualifies, and none', () => {
		const still = { reason: 'DUPLICATE' as const, duplicateOfPaperId: 'p2' };
		expect(keptDuplicate({ noReview: still, candidates })).toBe(still);
		const none = { reason: 'DUPLICATE' as const, duplicateOfPaperId: null };
		expect(keptDuplicate({ noReview: none, candidates: [] })).toBe(none);
	});
	test('clears only the duplicate once it no longer qualifies', () => {
		expect(
			keptDuplicate({ noReview: { reason: 'DUPLICATE', duplicateOfPaperId: 'p3' }, candidates })
		).toEqual({ reason: 'DUPLICATE', duplicateOfPaperId: null });
	});
});
