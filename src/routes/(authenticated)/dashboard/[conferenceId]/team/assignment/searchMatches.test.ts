import { describe, expect, it } from 'vitest';
import { boardState, type BoardRows } from './boardState';
import { seatedRoles } from '#lib/assignment/capacity';
import {
	draftedSizes,
	groupMatches,
	joinMatches,
	searchHits,
	searchedPoolSizes,
	seatHits,
	type SearchMatches
} from './searchMatches';

const delegation = (id: string, size: number, roleId: string | null = null) => ({
	id,
	assignedRoleId: roleId,
	members: Array.from({ length: size }, (_, i) => ({ id: `${id}-${i}`, isHeadDelegate: i === 0 }))
});

// France: 3 seats (2 + 1), Germany: 2, Amnesty: 2
const seated = seatedRoles({
	committees: [
		{ numOfSeatsPerDelegation: 2, roles: [{ id: 'nation-fra' }, { id: 'nation-deu' }] },
		{ numOfSeatsPerDelegation: 1, roles: [{ id: 'nation-fra' }] }
	],
	nonStateActors: [{ id: 'nsa-amnesty', seatAmount: 2 }]
});

const rows = (overrides: Partial<BoardRows> = {}): BoardRows => ({
	delegations: [
		delegation('open2', 2),
		delegation('fra', 3, 'nation-fra'),
		delegation('excluded', 1),
		delegation('small', 2, 'nsa-amnesty')
	],
	singleParticipants: [],
	units: [],
	draftSingleRoles: [],
	reviews: [{ delegationId: 'excluded', evaluation: 1, flagged: false, disqualified: true }],
	...overrides
});

const found = (...delegationIds: string[]): SearchMatches => ({
	delegationIds: new Set(delegationIds),
	singleParticipantIds: new Set()
});

describe('joinMatches', () => {
	it('adds the rows on the pool pages to the matches the roles hold', () => {
		const joined = joinMatches({ pages: [[{ id: 'p1' }], [{ id: 'p2' }]], seated: found('fra') });
		expect([...joined.delegationIds].toSorted()).toEqual(['fra', 'p1', 'p2']);
		expect(joined.singleParticipantIds.has('p1')).toBe(true);
	});
});

describe('groupMatches', () => {
	it('matches a delegation by its id and a converted single participant by theirs', () => {
		const matches = { delegationIds: new Set(['d']), singleParticipantIds: new Set(['s']) };
		expect(groupMatches({ group: { delegationId: 'd', singleParticipantId: null }, matches })).toBe(
			true
		);
		expect(groupMatches({ group: { delegationId: null, singleParticipantId: 's' }, matches })).toBe(
			true
		);
		expect(groupMatches({ group: { delegationId: 'x', singleParticipantId: null }, matches })).toBe(
			false
		);
	});
});

describe('searchHits', () => {
	const view = boardState(rows(), seated);

	it('counts a group in a larger role for its own size too, not one over capacity', () => {
		const larger = boardState(rows({ delegations: [delegation('two', 2, 'nation-fra')] }), seated);
		const hits = searchHits({
			view: larger,
			matches: found('two'),
			poolSizes: [],
			showDisqualified: false
		});
		expect([...hits.sizes].toSorted()).toEqual([2, 3]);
		expect([...hits.roleSeats]).toEqual([3]);
		const over = boardState(rows({ delegations: [delegation('five', 5, 'nation-deu')] }), seated);
		expect([
			...searchHits({ view: over, matches: found('five'), poolSizes: [], showDisqualified: false })
				.sizes
		]).toEqual([2]);
	});

	it("counts a group in a role for the role's seats, one in the pool for its size", () => {
		const hits = searchHits({
			view,
			matches: found('fra', 'open2'),
			poolSizes: [],
			showDisqualified: false
		});
		expect([...hits.sizes].toSorted()).toEqual([2, 3]);
		expect([...hits.roleSeats]).toEqual([3]);
	});

	it('counts a group of two in a role of two for the role', () => {
		const hits = searchHits({
			view,
			matches: found('small'),
			poolSizes: [],
			showDisqualified: false
		});
		expect([...hits.sizes]).toEqual([2]);
		expect([...hits.roleSeats]).toEqual([2]);
	});

	it('leaves out excluded groups unless they are shown', () => {
		const matches = found('excluded');
		expect(searchHits({ view, matches, poolSizes: [], showDisqualified: false }).sizes.size).toBe(
			0
		);
		expect([...searchHits({ view, matches, poolSizes: [], showDisqualified: true }).sizes]).toEqual(
			[1]
		);
	});

	it("adds the sizes whose pool the backend found something in, and nothing that doesn't match", () => {
		const hits = searchHits({ view, matches: found(), poolSizes: [4], showDisqualified: false });
		expect([...hits.sizes]).toEqual([4]);
		expect(hits.roleSeats.size).toBe(0);
	});
});

describe('seatHits', () => {
	it('lights the seat counts of roles with a match, and the size itself when its pool has one', () => {
		const hits = { sizes: new Set([2, 3]), roleSeats: new Set([3]) };
		expect([...seatHits({ hits, size: 2 })].toSorted()).toEqual([2, 3]);
		expect([
			...seatHits({ hits: { sizes: new Set([3]), roleSeats: new Set([3]) }, size: 2 })
		]).toEqual([3]);
	});
});

describe('searchedPoolSizes', () => {
	it('takes out the matches the draft gives a role, which the board shows there', () => {
		const counts = new Map([
			[2, 1],
			[3, 2],
			[4, 0]
		]);
		expect(searchedPoolSizes({ counts, drafted: [2, 3] })).toEqual([3]);
		expect(searchedPoolSizes({ counts, drafted: [] })).toEqual([2, 3]);
	});
});

describe('draftedSizes', () => {
	const unit = (id: string, roleId: string | null, assignedRoleId: string | null = null) => ({
		roleId,
		sourceDelegation: { id, assignedRoleId, members: [1, 2, 3] }
	});

	it('counts each matching delegation the draft gives a role once, whatever its parts', () => {
		const units = [unit('d', 'r1'), unit('d', 'r2'), unit('other', 'r1'), unit('back', null)];
		expect(draftedSizes({ units, matches: found('d', 'back') })).toEqual([3]);
	});

	it('leaves out delegations holding a live role: the backend does not count those', () => {
		expect(draftedSizes({ units: [unit('d', 'r1', 'r0')], matches: found('d') })).toEqual([]);
	});
});
