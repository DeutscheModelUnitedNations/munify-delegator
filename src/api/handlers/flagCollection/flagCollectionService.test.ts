import { beforeEach, describe, expect, test, vi } from 'vitest';

const sources = vi.hoisted(() => ({
	conference: { assignmentReleased: true } as { assignmentReleased: boolean } | undefined,
	committees: [] as unknown[],
	nsas: [] as unknown[],
	delegations: [] as unknown[],
	papers: [] as unknown[]
}));

vi.mock('#api/db/db', () => ({
	db: {
		query: {
			conference: { findFirst: async () => sources.conference },
			committee: { findMany: async () => sources.committees },
			conferenceRole: { findMany: async () => sources.nsas },
			delegation: { findMany: async () => sources.delegations },
			paper: { findMany: async () => sources.papers }
		}
	}
}));

const { buildFlagCollection } = await import('./flagCollectionService');

const nationRole = (id: string, alpha3Code: string) => ({
	id,
	nation: { alpha2Code: alpha3Code.slice(0, 2), alpha3Code }
});

beforeEach(() => {
	sources.conference = { assignmentReleased: true };
	sources.committees = [
		{
			abbreviation: 'GA',
			roles: [nationRole('r-deu', 'deu'), nationRole('r-fra', 'fra')],
			agendaItems: [{ id: 'a1', title: 'Item 1' }]
		}
	];
	sources.nsas = [
		{ id: 'r-nsa', name: 'NGO', abbreviation: 'N', icon: null },
		{ id: 'r-free', name: 'Free NGO', abbreviation: 'F', icon: null }
	];
	sources.delegations = [
		{ id: 'd1', assignedRole: { id: 'r-deu', kind: 'NATION', nationAlpha3Code: 'deu' } },
		{ id: 'd2', assignedRole: { id: 'r-nsa', kind: 'NON_STATE_ACTOR', nationAlpha3Code: null } },
		{ id: 'd3', assignedRole: null }
	];
	sources.papers = [
		{
			id: 'p1',
			delegationId: 'd1',
			agendaItemId: 'a1',
			type: 'POSITION_PAPER',
			status: 'ACCEPTED',
			versions: [{ id: 'v1', reviews: [{ createdAt: new Date(1000) }] }]
		}
	];
});

describe('buildFlagCollection', () => {
	test('only roles a delegation holds get a flag (#558)', async () => {
		const { flags, stats } = await buildFlagCollection('c1');
		expect(flags.map((flag) => flag.id).sort()).toEqual(['deu', 'r-nsa']);
		expect(stats).toMatchObject({ totalFlags: 2, totalPieces: 4, foundPieces: 1 });
	});

	test('no flags before the assignment is released (#558)', async () => {
		sources.conference = { assignmentReleased: false };
		const { flags, stats } = await buildFlagCollection('c1');
		expect(flags).toEqual([]);
		expect(stats.totalPieces).toBe(0);
	});

	test('the most complete flag comes first', async () => {
		const { flags } = await buildFlagCollection('c1');
		expect(flags[0]).toMatchObject({ id: 'deu', isComplete: true });
	});
});
