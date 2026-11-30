import { beforeEach, describe, expect, test, vi } from 'vitest';

const sources = vi.hoisted(() => ({
	conference: { assignmentReleased: true } as { assignmentReleased: boolean } | undefined,
	committees: [] as unknown[],
	nsas: [] as unknown[],
	delegations: [] as unknown[],
	papers: [] as unknown[]
}));

const query = vi.hoisted(() => ({
	conference: { findFirst: async () => sources.conference },
	committee: { findMany: async () => sources.committees },
	conferenceRole: { findMany: async () => sources.nsas },
	delegation: { findMany: async () => sources.delegations },
	paper: { findMany: async () => sources.papers }
}));

vi.mock('#api/db/db', () => ({ db: { query } }));

const { buildFlagCollection, flagOfRole } = await import('./flagCollectionService');

const nationRole = (id: string, alpha3Code: string) => ({
	id,
	nation: { alpha2Code: alpha3Code.slice(0, 2), alpha3Code }
});

beforeEach(() => {
	sources.conference = { assignmentReleased: true };
	sources.committees = [
		{
			abbreviation: 'GA',
			roles: [nationRole('r-deu', 'deu'), nationRole('r-fra', 'fra'), { id: 'r-x', nation: null }],
			agendaItems: [{ id: 'a1', title: 'Item 1' }]
		},
		{
			abbreviation: 'SC',
			roles: [nationRole('r-deu', 'deu')],
			agendaItems: [{ id: 'a2', title: 'Item 2' }]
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
			versions: [
				{ id: 'v1', reviews: [{ createdAt: new Date(2000) }] },
				{ id: 'v2', reviews: [{ createdAt: new Date(1000) }] }
			]
		},
		{
			id: 'p2',
			delegationId: 'd2',
			agendaItemId: null,
			type: 'INTRODUCTION_PAPER',
			status: 'SUBMITTED',
			versions: [{ id: 'v3', reviews: [] }]
		},
		{
			id: 'p3',
			delegationId: 'd3',
			agendaItemId: 'a1',
			type: 'POSITION_PAPER',
			status: 'SUBMITTED',
			versions: []
		}
	];
});

describe('buildFlagCollection', () => {
	test('a nation has one piece per agenda item of each of its committees', async () => {
		const { flags } = await buildFlagCollection('c1');
		const deu = flags.find((flag) => flag.id === 'deu');
		expect(deu?.pieces.map((piece) => [piece.id, piece.state])).toEqual([
			['deu:a1', 'FOUND'],
			['deu:a2', 'LOCKED']
		]);
	});

	test('counts the papers of the delegation holding the role', async () => {
		const { flags, stats } = await buildFlagCollection('c1');
		expect(flags.find((flag) => flag.id === 'r-nsa')?.pieces[0].state).toBe('UNLOCKED');
		expect(stats).toMatchObject({
			totalFlags: 2,
			totalPieces: 5,
			foundPieces: 1,
			unlockedPieces: 1
		});
	});
});

describe('roles nobody holds (#558)', () => {
	test('get no flag', async () => {
		const { flags } = await buildFlagCollection('c1');
		expect(flags.map((flag) => flag.id).sort()).toEqual(['deu', 'r-nsa']);
	});

	test('no flags before the assignment is released', async () => {
		sources.conference = { assignmentReleased: false };
		const { flags, stats } = await buildFlagCollection('c1');
		expect(flags).toEqual([]);
		expect(stats.totalPieces).toBe(0);
	});
});

describe('flagOfRole', () => {
	test("reads one role's flag", async () => {
		// TYPE-SAFETY-EXCEPTION: the mocked query object stands in for a transaction.
		const tx = { query } as unknown as Parameters<typeof flagOfRole>[0]['tx'];
		const nation = await flagOfRole({
			tx,
			conferenceId: 'c1',
			role: { id: 'r-deu', nationAlpha3Code: 'deu' }
		});
		expect(nation).toMatchObject({ id: 'deu', foundPieces: 1, totalPieces: 2 });
		const nsa = await flagOfRole({
			tx,
			conferenceId: 'c1',
			role: { id: 'r-nsa', nationAlpha3Code: null }
		});
		expect(nsa).toMatchObject({ id: 'r-nsa', totalPieces: 3 });
		const none = await flagOfRole({
			tx,
			conferenceId: 'c1',
			role: { id: 'r-none', nationAlpha3Code: null }
		});
		expect(none).toBeNull();
	});
});
