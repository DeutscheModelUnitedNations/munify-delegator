import { beforeEach, describe, expect, test, vi } from 'vitest';

const delegationMembers = vi.fn();
const committeeAgendaItems = vi.fn();
const fetchWritablePaperTypes = vi.fn();

vi.mock('#lib/api/rumbleClient/client', () => ({
	client: { liveQuery: { delegationMembers, committeeAgendaItems } }
}));
vi.mock('../writablePaperTypes', () => ({ fetchWritablePaperTypes }));
vi.mock('../paperDisplay', () => ({
	paperEntityName: (delegation: { assignedRole: { name: string | null } | null }) =>
		delegation.assignedRole?.name ?? undefined
}));

const { fetchNewPaperContext } = await import('./newPaperContext');

const member = {
	id: 'member-1',
	assignedCommittee: { id: 'ga', name: 'General Assembly', agendaItems: [] },
	delegation: { id: 'delegation-1', assignedRole: { kind: 'NATION', name: 'Kenya', nation: null } }
};
const agendaItems = [{ id: 'item-1', title: 'Water', committee: { abbreviation: 'GA' } }];

beforeEach(() => {
	delegationMembers.mockResolvedValue([member]);
	committeeAgendaItems.mockResolvedValue(agendaItems);
	fetchWritablePaperTypes.mockResolvedValue([
		'INTRODUCTION_PAPER',
		'POSITION_PAPER',
		'WORKING_PAPER'
	]);
});

describe('fetchNewPaperContext', () => {
	test('seeds the form with the delegation, its committee and the type asked for', async () => {
		const context = await fetchNewPaperContext({
			conferenceId: 'c1',
			userId: 'u1',
			typeParam: 'INTRODUCTION_PAPER'
		});
		expect(context.form.data).toMatchObject({
			delegation: 'Kenya',
			committee: 'General Assembly',
			type: 'INTRODUCTION_PAPER'
		});
		expect(context.delegationMember).toBe(member);
		expect(context.conferenceAgendaItems).toBe(agendaItems);
	});

	test('writes a position paper unless another offered type is asked for', async () => {
		fetchWritablePaperTypes.mockResolvedValue(['POSITION_PAPER', 'WORKING_PAPER']);
		expect(
			(await fetchNewPaperContext({ conferenceId: 'c1', userId: 'u1', typeParam: null })).form.data
				.type
		).toBe('POSITION_PAPER');
		expect(
			(await fetchNewPaperContext({ conferenceId: 'c1', userId: 'u1', typeParam: 'WORKING_PAPER' }))
				.form.data.type
		).toBe('POSITION_PAPER');
	});

	test("offers the conference's types for the delegation's role, without working papers", async () => {
		fetchWritablePaperTypes.mockResolvedValue(['POSITION_PAPER', 'WORKING_PAPER']);
		const context = await fetchNewPaperContext({
			conferenceId: 'c1',
			userId: 'u1',
			typeParam: 'INTRODUCTION_PAPER'
		});
		expect(fetchWritablePaperTypes).toHaveBeenCalledWith({ conferenceId: 'c1', isNSA: false });
		expect(context.types).toEqual(['POSITION_PAPER']);
		// The type asked for is not offered, so the first that is
		expect(context.form.data.type).toBe('POSITION_PAPER');
	});

	test('starts with the first offered type, and offers none when the conference offers none', async () => {
		fetchWritablePaperTypes.mockResolvedValue(['INTRODUCTION_PAPER', 'POSITION_PAPER']);
		expect(
			(await fetchNewPaperContext({ conferenceId: 'c1', userId: 'u1', typeParam: null })).form.data
				.type
		).toBe('INTRODUCTION_PAPER');
		fetchWritablePaperTypes.mockResolvedValue(['WORKING_PAPER']);
		expect(
			(await fetchNewPaperContext({ conferenceId: 'c1', userId: 'u1', typeParam: null })).types
		).toEqual([]);
	});

	test('leaves the names empty for a delegation without a role or committee', async () => {
		delegationMembers.mockResolvedValue([
			{ ...member, assignedCommittee: null, delegation: { id: 'd', assignedRole: null } }
		]);
		const { form } = await fetchNewPaperContext({
			conferenceId: 'c1',
			userId: 'u1',
			typeParam: null
		});
		expect(form.data.delegation).toBe('');
		expect(form.data.committee).toBeUndefined();
	});

	test('refuses someone who is not in a delegation', async () => {
		delegationMembers.mockResolvedValue([]);
		await expect(
			fetchNewPaperContext({ conferenceId: 'c1', userId: 'u1', typeParam: null })
		).rejects.toMatchObject({ status: 400 });
	});
});
