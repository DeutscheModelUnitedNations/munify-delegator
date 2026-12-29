import { describe, expect, test } from 'vitest';
import { groupPapersByCommittee } from './papersByCommittee';

const agendaItem = ({ id, committee }: { id: string; committee: string | null }) => ({
	id,
	committee: committee === null ? null : { id: committee }
});
const paper = (id: string, item: ReturnType<typeof agendaItem> | null) => ({
	id,
	agendaItem: item
});

describe('groupPapersByCommittee', () => {
	test('nests papers by committee, then agenda item, in the order they come', () => {
		const climate = agendaItem({ id: 'climate', committee: 'GA' });
		const water = agendaItem({ id: 'water', committee: 'GA' });
		const peace = agendaItem({ id: 'peace', committee: 'SC' });
		const groups = groupPapersByCommittee([
			paper('p1', climate),
			paper('p2', peace),
			paper('p3', water),
			paper('p4', climate)
		]);
		expect(
			groups.map((group) => [
				group.committee.id,
				group.agendaItems.map((item) => [item.agendaItem.id, item.papers.map((p) => p.id)])
			])
		).toEqual([
			[
				'GA',
				[
					['climate', ['p1', 'p4']],
					['water', ['p3']]
				]
			],
			['SC', [['peace', ['p2']]]]
		]);
	});

	test('skips papers without an agenda item or whose agenda item has no committee', () => {
		const orphan = agendaItem({ id: 'x', committee: null });
		expect(groupPapersByCommittee([paper('intro', null), paper('orphan', orphan)])).toEqual([]);
	});
});
