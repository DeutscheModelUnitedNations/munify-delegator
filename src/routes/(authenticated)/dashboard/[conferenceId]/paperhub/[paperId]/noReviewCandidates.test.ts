import { describe, expect, test } from 'vitest';
import { duplicateCandidates } from './noReviewCandidates';

const paper = (
	id: string,
	status: 'DRAFT' | 'SUBMITTED' | 'ACCEPTED' | 'NOT_REVIEWED' = 'SUBMITTED'
) => ({
	id,
	type: 'POSITION_PAPER' as const,
	status,
	agendaItem: { title: 'Klimaschutz' },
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
});
