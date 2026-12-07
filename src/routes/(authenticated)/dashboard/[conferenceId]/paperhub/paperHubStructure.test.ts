import { describe, expect, test, vi } from 'vitest';

vi.mock('#lib/api/rumbleClient/client', () => ({ client: {} }));

const { committeesWithPapers } = await import('./paperHubStructure');

const committees = [
	{ id: 'gv', agendaItems: [{ id: 'climate' }, { id: 'water' }] },
	{ id: 'sr', agendaItems: [{ id: 'peace' }] },
	{ id: 'empty', agendaItems: [] }
];

describe('committeesWithPapers', () => {
	test('keeps every committee and topic, without papers while they load', () => {
		const result = committeesWithPapers({ committees, grouped: undefined });
		expect(result.map((c) => c.committee.id)).toEqual(['gv', 'sr', 'empty']);
		expect(result[0].agendaItems.map((topic) => topic.agendaItem.id)).toEqual(['climate', 'water']);
		expect(result.every((c) => c.papers === undefined)).toBe(true);
		expect(result[0].agendaItems.every((topic) => topic.papers === undefined)).toBe(true);
	});

	test('fills in the papers once loaded, with none for topics nobody wrote on', () => {
		const result = committeesWithPapers({
			committees,
			grouped: [
				{
					agendaItems: [
						{ agendaItem: { id: 'water' }, papers: ['w1', 'w2'] },
						// a topic created since the structure loaded
						{ agendaItem: { id: 'new' }, papers: ['n1'] }
					]
				},
				{ agendaItems: [{ agendaItem: { id: 'peace' }, papers: ['p1'] }] }
			]
		});
		expect(result[0].agendaItems.map((topic) => topic.papers)).toEqual([[], ['w1', 'w2']]);
		expect(result[0].papers).toEqual(['w1', 'w2']);
		expect(result[1].papers).toEqual(['p1']);
		expect(result[2].papers).toEqual([]);
	});
});
