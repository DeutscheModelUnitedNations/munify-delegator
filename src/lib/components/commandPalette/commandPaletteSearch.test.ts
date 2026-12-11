import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
	users: vi.fn(),
	delegations: vi.fn(),
	singleParticipants: vi.fn(),
	committees: vi.fn(),
	committeeAgendaItems: vi.fn(),
	paymentTransactions: vi.fn(),
	conferenceParticipants: vi.fn(),
	schools: vi.fn()
}));

vi.mock('#lib/api/rumbleClient/client', () => ({ client: { query: mocks } }));

import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
import { searchConference } from './commandPaletteSearch';
import { logger } from '#lib/logger';

const conferenceId = 'conf-1';
const inConference = { conferenceId: { eq: conferenceId } };
/** Registrations reach their conference through the participant row. */
const registeredIn = { conference: { id: { eq: conferenceId } } };
/** Only people whose email the caller may read: a masked email fails the whole query. */
const emailReadable = { email: { isNotNull: true } };
const noRoles = {
	teamMember: [],
	conferenceSupervisor: [],
	delegationMemberships: [],
	singleParticipant: [],
	waitingListEntry: []
};

/** The `__args` the mock was last called with. */
function argsOf(mock: ReturnType<typeof vi.fn>, call = 0) {
	return mock.mock.calls[call][0].__args;
}

/**
 * `delegations` is asked twice: for the delegation group and for the seats, whose query is the
 * one that matches the assigned role. Answers only the one asked for.
 */
function answerDelegations(asked: 'delegations' | 'seats', rows: unknown[]) {
	mocks.delegations.mockImplementation(async ({ __args }) =>
		JSON.stringify(__args.where).includes('assignedRole') === (asked === 'seats') ? rows : []
	);
}

beforeEach(() => {
	for (const mock of Object.values(mocks)) mock.mockReset().mockResolvedValue([]);
});

describe('searchConference', () => {
	test('a term that is too short asks nothing', async () => {
		const results = await searchConference({ conferenceId, searchTerm: ' a ' });
		expect(results).toEqual({
			users: [],
			delegations: [],
			schools: [],
			seats: [],
			committees: [],
			foreignUsers: [],
			transactions: []
		});
		for (const mock of Object.values(mocks)) expect(mock).not.toHaveBeenCalled();
	});

	describe('people', () => {
		test('the term is passed to the search as typed, not split into words', async () => {
			await searchConference({ conferenceId, searchTerm: '  anna   schmidt ' });

			expect(mocks.users.mock.calls.map(([call]) => call.__args.search)).toEqual([
				{ term: 'anna   schmidt' },
				{ term: 'anna   schmidt' }
			]);
		});

		test('there is one query per group', async () => {
			await searchConference({ conferenceId, searchTerm: 'anna' });
			expect(mocks.users).toHaveBeenCalledTimes(2);
			expect(argsOf(mocks.users, 0).limit).toBe(10);
		});

		test('members are anyone with a part in the conference, waiting list included', async () => {
			await searchConference({ conferenceId, searchTerm: 'anna' });

			const { OR, email } = argsOf(mocks.users, 0).where;
			expect(email).toEqual(emailReadable.email);
			expect(OR).toEqual([
				{ delegationMemberships: registeredIn },
				{ singleParticipant: registeredIn },
				{ conferenceSupervisor: registeredIn },
				{ teamMember: inConference },
				{ waitingListEntry: inConference }
			]);
		});

		test('foreign users are the ones without any part', async () => {
			await searchConference({ conferenceId, searchTerm: 'anna' });

			const { OR } = argsOf(mocks.users, 0).where;
			expect(argsOf(mocks.users, 1).where).toEqual({ NOT: { OR }, ...emailReadable });
		});

		test('the owner of an access card is found by the card id, once', async () => {
			const owner = {
				id: 'u1',
				givenName: 'A',
				familyName: 'B',
				email: 'a@b.c',
				...noRoles,
				singleParticipant: [{}]
			};
			mocks.conferenceParticipants.mockResolvedValue([{ user: owner }]);
			mocks.users.mockResolvedValueOnce([owner]);

			const { users } = await searchConference({ conferenceId, searchTerm: 'CARD-0007' });

			expect(argsOf(mocks.conferenceParticipants).where).toEqual({
				...inConference,
				accessCardId: { ilike: '%CARD-0007%' },
				user: emailReadable
			});
			expect(users.map((user) => [user.id, user.participationType])).toEqual([['u1', 'single']]);
		});

		test('each result is typed by its role', async () => {
			mocks.users.mockResolvedValueOnce([
				{ id: 'u1', givenName: 'A', familyName: 'B', email: 'a@b.c', ...noRoles, teamMember: [{}] },
				{
					id: 'u2',
					givenName: 'C',
					familyName: 'D',
					email: 'c@d.e',
					...noRoles,
					waitingListEntry: [{}]
				}
			]);
			mocks.users.mockResolvedValueOnce([
				{ id: 'u3', givenName: 'E', familyName: 'F', email: 'e@f.g' }
			]);

			const { users, foreignUsers } = await searchConference({ conferenceId, searchTerm: 'anna' });

			expect(users.map((user) => [user.id, user.participationType])).toEqual([
				['u1', 'team'],
				['u2', 'waitingList']
			]);
			expect(foreignUsers).toEqual([{ id: 'u3', givenName: 'E', familyName: 'F', email: 'e@f.g' }]);
		});
	});

	describe('seats', () => {
		test('a nation is found by its translated name and searched by code', async () => {
			await searchConference({
				conferenceId,
				searchTerm: getFullTranslatedCountryNameFromISO3Code('FRA')
			});

			const { where } = argsOf(mocks.delegations, 1);
			expect(where.conferenceId).toEqual(inConference.conferenceId);
			expect(where.OR[0].assignedRole.nationAlpha3Code.in).toContain('FRA');
		});

		test('non-state actors are matched by name or abbreviation', async () => {
			await searchConference({ conferenceId, searchTerm: 'zzzzqqq' });

			const { where } = argsOf(mocks.delegations, 1);
			// No nation resembles the term, so the nation condition is left out entirely
			expect(where.OR).toEqual([
				{
					assignedRole: {
						OR: [{ name: { ilike: '%zzzzqqq%' } }, { abbreviation: { ilike: '%zzzzqqq%' } }]
					}
				},
				{ id: { eq: 'zzzzqqq' }, assignedRoleId: { isNotNull: true } }
			]);
		});

		test('roles are matched by name among the single participants', async () => {
			await searchConference({ conferenceId, searchTerm: 'press' });

			expect(argsOf(mocks.singleParticipants).where).toEqual({
				...registeredIn,
				OR: [
					{ assignedRole: { name: { ilike: '%press%' } } },
					{ id: { eq: 'press' }, assignedRoleId: { isNotNull: true } }
				]
			});
		});

		test("a delegation seat shows its nation, its members' schools and head delegate", async () => {
			answerDelegations('seats', [
				{
					id: 'd1',
					assignedRole: { nationAlpha3Code: 'FRA', name: null },
					members: [
						{ isHeadDelegate: false, user: { id: 'u1' }, school: { name: 'Gym' } },
						{ isHeadDelegate: true, user: { id: 'u2' }, school: null }
					]
				}
			]);

			const { seats } = await searchConference({ conferenceId, searchTerm: 'frankreich' });

			expect(seats).toEqual([
				{
					id: 'd1',
					title: getFullTranslatedCountryNameFromISO3Code('FRA'),
					subtitle: 'Gym',
					holderUserId: 'u2'
				}
			]);
		});

		test('a delegation seat without a nation is named after its non-state actor, or its id', async () => {
			const base = { members: [] };
			answerDelegations('seats', [
				{ ...base, id: 'd1', assignedRole: { nationAlpha3Code: null, name: 'Red Cross' } },
				{ ...base, id: 'd2', assignedRole: null }
			]);

			const { seats } = await searchConference({ conferenceId, searchTerm: 'cross' });

			expect(seats.map((seat) => [seat.title, seat.holderUserId])).toEqual([
				['Red Cross', null],
				['d2', null]
			]);
		});

		test('a single participant seat shows its role and its holder', async () => {
			mocks.singleParticipants.mockResolvedValueOnce([
				{
					id: 's1',
					assignedRole: { name: 'Press' },
					user: { id: 'u7', givenName: 'Ada', familyName: 'Lovelace' }
				}
			]);

			const { seats } = await searchConference({ conferenceId, searchTerm: 'press' });

			expect(seats).toEqual([
				{ id: 's1', title: 'Press', subtitle: 'Ada Lovelace', holderUserId: 'u7' }
			]);
		});
	});

	describe('committees', () => {
		test('committees come before their agenda items, both searched by rumble', async () => {
			mocks.committees.mockResolvedValueOnce([
				{ id: 'c1', name: 'Security Council', abbreviation: 'SC' }
			]);
			mocks.committeeAgendaItems.mockResolvedValueOnce([
				{ id: 'a1', title: 'Sanctions', committee: { id: 'c1', abbreviation: 'SC' } }
			]);

			const { committees } = await searchConference({ conferenceId, searchTerm: 'sec' });

			expect(argsOf(mocks.committees).search).toEqual({ term: 'sec' });
			expect(argsOf(mocks.committeeAgendaItems).where).toEqual({ committee: inConference });
			expect(committees).toEqual([
				{
					id: 'c1',
					title: 'Security Council',
					subtitle: 'SC',
					committeeId: 'c1',
					agendaItemId: null
				},
				{ id: 'a1', title: 'Sanctions', subtitle: 'SC', committeeId: 'c1', agendaItemId: 'a1' }
			]);
		});
	});

	describe('transactions and delegations', () => {
		test('transactions carry their currency, EUR when the conference has none', async () => {
			const received = new Date('2026-03-01T10:00:00Z');
			mocks.paymentTransactions.mockResolvedValueOnce([
				{ id: 't1', amount: 10, recievedAt: received, conference: { currency: 'USD' } },
				{ id: 't2', amount: 5, recievedAt: null, conference: { currency: null } }
			]);

			const { transactions } = await searchConference({ conferenceId, searchTerm: 'ref' });

			expect(transactions).toEqual([
				{ id: 't1', amount: 10, currency: 'USD', recievedAt: received.toISOString() },
				{ id: 't2', amount: 5, currency: 'EUR', recievedAt: null }
			]);
		});

		test('delegations report their size and head delegate', async () => {
			answerDelegations('delegations', [
				{
					id: 'd1',
					assignedRole: null,
					members: [
						{ isHeadDelegate: true, user: { id: 'u1' }, school: { name: 'Gym' } },
						{ isHeadDelegate: false, user: { id: 'u2' }, school: { name: 'Lyzeum' } }
					]
				}
			]);

			const { delegations } = await searchConference({ conferenceId, searchTerm: 'gym' });

			expect(delegations).toEqual([
				{ id: 'd1', school: 'Gym, Lyzeum', memberCount: 2, headDelegateUserId: 'u1' }
			]);
		});
	});

	describe('schools', () => {
		test('are not asked for unless the caller may open the schools page', async () => {
			const { schools } = await searchConference({ conferenceId, searchTerm: 'gym' });

			expect(mocks.schools).not.toHaveBeenCalled();
			expect(schools).toEqual([]);
		});

		test('are searched by rumble among every school, not only those of the conference', async () => {
			mocks.schools.mockResolvedValueOnce([
				{ id: 's1', name: 'Goethe-Gymnasium', city: 'Berlin' },
				{ id: 's2', name: 'Gymnasium Nord', city: null }
			]);

			const { schools } = await searchConference({
				conferenceId,
				searchTerm: ' gym ',
				withSchools: true
			});

			expect(argsOf(mocks.schools)).toEqual({
				search: { term: 'gym' },
				limit: 10
			});
			expect(schools).toEqual([
				{ id: 's1', name: 'Goethe-Gymnasium', city: 'Berlin' },
				{ id: 's2', name: 'Gymnasium Nord', city: null }
			]);
		});
	});

	test('a delegation is found again by its id, as a past search replays it', async () => {
		await searchConference({ conferenceId, searchTerm: 'cef4dbbbe7f865fa542f1ff2' });

		const delegationGroup = mocks.delegations.mock.calls
			.map(([query]) => query.__args.where)
			.find((where) => !JSON.stringify(where).includes('assignedRole'));
		expect(delegationGroup.OR).toContainEqual({ id: { eq: 'cef4dbbbe7f865fa542f1ff2' } });
	});

	test('a failing group is logged and leaves the others', async () => {
		const error = new Error('column "search_distance" does not exist');
		const logged = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
		mocks.paymentTransactions.mockRejectedValueOnce(error);
		mocks.schools.mockResolvedValueOnce([{ id: 's1', name: 'Gym', city: null }]);

		const { transactions, schools } = await searchConference({
			conferenceId,
			searchTerm: 'gym',
			withSchools: true
		});

		expect(transactions).toEqual([]);
		expect(schools).toEqual([{ id: 's1', name: 'Gym', city: null }]);
		expect(logged).toHaveBeenCalledWith('A command palette search failed', {
			group: 'transactions',
			error
		});
		logged.mockRestore();
	});
});
