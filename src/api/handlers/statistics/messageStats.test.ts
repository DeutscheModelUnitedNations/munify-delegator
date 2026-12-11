import { describe, expect, it } from 'vitest';
import {
	maskCounts,
	messageCommitteeInboxesOf,
	messageHoursOf,
	messageInboxesOf,
	messageNetworkOf,
	messageReachOf,
	messageResponsesOf,
	messageTimelineOf,
	messageTotalsOf
} from './messageStats';

const conferenceId = 'c';

const team = (
	inbox: 'PARTICIPANT_CARE' | 'CHAIR' | 'CONSULTANT' | 'TRUSTED_PERSON' | 'ROLE_SUPPORT',
	messages: number,
	committeeId: string | null = null
) => ({ conferenceId, kind: 'TEAM' as const, inbox, committeeId, chats: 1, messages });

const shown = (count: number) => ({ count, fewerThanFive: false });
const small = { count: null, fewerThanFive: true };
const withheld = { count: null, fewerThanFive: false };
const exactly = (count: number) => ({ lo: count, hi: count });

describe('maskCounts', () => {
	it('withholds one to four and keeps zeros', () => {
		expect(maskCounts({ counts: [0, 3, 4, 5, 20], total: exactly(32) })).toEqual([
			shown(0),
			small,
			small,
			shown(5),
			shown(20)
		]);
	});

	it('withholds the smallest other count when the total would give a single small one away', () => {
		expect(maskCounts({ counts: [30, 2, 0, 7], total: exactly(39) })).toEqual([
			shown(30),
			small,
			shown(0),
			withheld
		]);
	});

	it('withholds the smallest count when a withheld total would be their sum', () => {
		expect(maskCounts({ counts: [6, 0, 9], total: { lo: 5, hi: Infinity } })).toEqual([
			withheld,
			shown(0),
			shown(9)
		]);
	});

	it('leaves everything shown when nothing is small and the total is shown', () => {
		expect(maskCounts({ counts: [6, 9], total: exactly(15) })).toEqual([shown(6), shown(9)]);
	});

	// Two small counts adding up to what the shown ones leave: both are one
	it('withholds more while small counts add up to the only value they can take', () => {
		expect(maskCounts({ counts: [40, 1, 0, 1, 0], total: exactly(42) })).toEqual([
			withheld,
			small,
			shown(0),
			small,
			shown(0)
		]);
	});

	// Withholding the five leaves six for it and the one, and five is its least
	it('withholds more while a withheld count of at least five still pins a small one', () => {
		expect(maskCounts({ counts: [40, 5, 0, 1, 0], total: exactly(46) })).toEqual([
			withheld,
			withheld,
			shown(0),
			small,
			shown(0)
		]);
	});

	it('stops once a small count can take several values', () => {
		expect(maskCounts({ counts: [40, 8, 0, 2, 0], total: exactly(50) })).toEqual([
			shown(40),
			withheld,
			shown(0),
			small,
			shown(0)
		]);
	});

	it('keeps a small withheld total from following from the counts', () => {
		// Two committees with one message each and an inbox of one to four
		expect(maskCounts({ counts: [1, 0, 1], total: { lo: 1, hi: 4 } })).toEqual([
			small,
			shown(0),
			small
		]);
		expect(maskCounts({ counts: [0, 0], total: { lo: 1, hi: 4 } })).toEqual([shown(0), shown(0)]);
	});
});

describe('messageTotalsOf', () => {
	it('adds up messages and chats per kind of chat', () => {
		const totals = messageTotalsOf([
			team('PARTICIPANT_CARE', 10),
			team('TRUSTED_PERSON', 2),
			{ conferenceId, kind: 'DIRECT', inbox: null, committeeId: null, chats: 4, messages: 40 },
			{ conferenceId, kind: 'DELEGATION', inbox: null, committeeId: null, chats: 2, messages: 7 },
			{ conferenceId, kind: 'COMMITTEE', inbox: null, committeeId: null, chats: 1, messages: 3 },
			{ conferenceId, kind: 'ROLE', inbox: null, committeeId: null, chats: 1, messages: 1 }
		]);
		expect(totals.messages).toEqual({
			team: 12,
			direct: 40,
			delegationGroups: 7,
			committeeGroups: 3,
			roleGroups: 1,
			total: 63
		});
		expect(totals.chats).toMatchObject({ team: 2, direct: 4, total: 10 });
	});
});

describe('messageInboxesOf', () => {
	it('keeps the trusted persons one inbox and hides their small count', () => {
		const inboxes = messageInboxesOf([
			team('PARTICIPANT_CARE', 40),
			team('CHAIR', 8, 'gv'),
			team('CHAIR', 6, 'sr'),
			team('TRUSTED_PERSON', 2)
		]);
		expect(inboxes).toEqual({
			participantCare: shown(40),
			// the only other one, so the trusted persons' count cannot be worked out from the total
			chairs: withheld,
			consultants: shown(0),
			trustedPersons: small,
			roleSupport: shown(0)
		});
	});
});

describe('messageCommitteeInboxesOf', () => {
	const committees = [
		{ id: 'sr', name: 'Sicherheitsrat', abbreviation: 'SR' },
		{ id: 'gv', name: 'Generalversammlung', abbreviation: 'GV' }
	];

	it('lists every committee by abbreviation and masks small counts', () => {
		const rows = messageCommitteeInboxesOf({
			committees,
			rows: [team('PARTICIPANT_CARE', 20), team('CHAIR', 12, 'gv'), team('CHAIR', 3, 'sr')]
		});
		expect(rows.map((row) => row.abbreviation)).toEqual(['GV', 'SR']);
		expect(rows.map((row) => row.chairs)).toEqual([withheld, small]);
		expect(rows.map((row) => row.consultants)).toEqual([shown(0), shown(0)]);
	});

	it('withholds a committee when the withheld inbox figure would be their sum', () => {
		const rows = messageCommitteeInboxesOf({
			committees,
			rows: [
				team('PARTICIPANT_CARE', 20),
				team('CHAIR', 8, 'gv'),
				team('CHAIR', 6, 'sr'),
				team('TRUSTED_PERSON', 1)
			]
		});
		// the chairs' figure is withheld to protect the trusted persons' one...
		expect(messageInboxesOf([team('CHAIR', 14), team('TRUSTED_PERSON', 1)]).chairs).toEqual(
			withheld
		);
		// ...so their committees do not add up to it either
		expect(rows.map((row) => row.chairs)).toEqual([shown(8), withheld]);
	});

	it('masks a committee deleted since the last refresh along, without listing it', () => {
		const rows = messageCommitteeInboxesOf({
			committees,
			rows: [
				team('PARTICIPANT_CARE', 20),
				team('CHAIR', 3, 'deleted'),
				team('CHAIR', 6, 'gv'),
				team('CHAIR', 5, 'sr')
			]
		});
		expect(rows.map((row) => row.committeeId)).toEqual(['gv', 'sr']);
		// the chairs' 14 less the listed ones would give the deleted committee's 3 away
		expect(rows.map((row) => row.chairs)).toEqual([shown(6), withheld]);
	});
});

describe('messageTimelineOf', () => {
	it('fills the days without messages and sorts kinds into team, direct and groups', () => {
		const timeline = messageTimelineOf([
			{ conferenceId, kind: 'TEAM', day: '2026-12-01', hour: 9, messages: 2 },
			{ conferenceId, kind: 'COMMITTEE', day: '2026-12-03', hour: 10, messages: 1 },
			{ conferenceId, kind: 'DELEGATION', day: '2026-12-03', hour: 11, messages: 4 },
			{ conferenceId, kind: 'DIRECT', day: '2026-12-03', hour: 11, messages: 3 }
		]);
		expect(timeline).toEqual([
			{ date: new Date('2026-12-01T00:00:00Z'), team: 2, direct: 0, groups: 0 },
			{ date: new Date('2026-12-02T00:00:00Z'), team: 0, direct: 0, groups: 0 },
			{ date: new Date('2026-12-03T00:00:00Z'), team: 0, direct: 3, groups: 5 }
		]);
	});

	it('is empty without messages', () => {
		expect(messageTimelineOf([])).toEqual([]);
	});
});

describe('messageHoursOf', () => {
	it('adds the days up by weekday, Monday first and Sunday 7', () => {
		expect(
			messageHoursOf([
				// a Monday and the Monday after
				{ conferenceId, kind: 'TEAM', day: '2026-12-07', hour: 20, messages: 2 },
				{ conferenceId, kind: 'DIRECT', day: '2026-12-14', hour: 20, messages: 3 },
				{ conferenceId, kind: 'DIRECT', day: '2026-12-13', hour: 8, messages: 1 }
			])
		).toEqual([
			{ weekday: 1, hour: 20, messages: 5 },
			{ weekday: 7, hour: 8, messages: 1 }
		]);
	});
});

describe('messageReachOf', () => {
	it('counts each seated participant once overall and once per kind they wrote in', () => {
		const row = (
			flags: Partial<{
				wroteTeam: boolean;
				wroteDirect: boolean;
				wroteDelegationGroup: boolean;
				wroteCommitteeGroup: boolean;
				wroteRoleGroup: boolean;
			}>,
			participants: number
		) => ({
			conferenceId,
			wroteTeam: false,
			wroteDirect: false,
			wroteDelegationGroup: false,
			wroteCommitteeGroup: false,
			wroteRoleGroup: false,
			...flags,
			participants
		});
		expect(
			messageReachOf([
				row({}, 50),
				row({ wroteTeam: true, wroteDirect: true }, 10),
				row({ wroteDirect: true }, 5),
				row({ wroteRoleGroup: true }, 1)
			])
		).toEqual({
			seated: 66,
			wroteAny: 16,
			wroteTeam: 10,
			wroteDirect: 15,
			wroteDelegationGroup: 0,
			wroteCommitteeGroup: 0,
			wroteRoleGroup: 1
		});
	});
});

describe('messageResponsesOf', () => {
	it('turns the median into minutes', () => {
		expect(
			messageResponsesOf([
				{
					conferenceId,
					answered: 4,
					unanswered: 1,
					medianSeconds: 5430,
					waiting: 2,
					archived: 3
				}
			])
		).toEqual({ answered: 4, unanswered: 1, medianMinutes: 91, waiting: 2, archived: 3 });
	});

	it('is all zeros before the first team chat', () => {
		expect(messageResponsesOf([])).toEqual({
			answered: 0,
			unanswered: 0,
			medianMinutes: null,
			waiting: 0,
			archived: 0
		});
	});
});

describe('messageNetworkOf', () => {
	const network = messageNetworkOf({
		committees: [
			{ id: 'gv', name: 'Generalversammlung', abbreviation: 'GV' },
			{ id: 'sr', name: 'Sicherheitsrat', abbreviation: 'SR' },
			{ id: 'quiet', name: 'Ohne Nachrichten', abbreviation: 'ON' }
		],
		customRoles: [{ id: 'press', name: 'Presse', abbreviation: null, icon: 'newspaper' }],
		rows: [
			{
				conferenceId,
				fromKind: 'COMMITTEE',
				fromId: 'gv',
				toKind: 'COMMITTEE',
				toId: 'gv',
				messages: 12
			},
			{
				conferenceId,
				fromKind: 'COMMITTEE',
				fromId: 'gv',
				toKind: 'COMMITTEE',
				toId: 'sr',
				messages: 3
			},
			{
				conferenceId,
				fromKind: 'ROLE',
				fromId: 'press',
				toKind: 'COMMITTEE',
				toId: 'sr',
				messages: 5
			},
			{
				conferenceId,
				fromKind: 'OTHER',
				fromId: null,
				toKind: 'COMMITTEE',
				toId: 'gv',
				messages: 1
			}
		]
	});

	it('has a node per place with messages, sent and received counted', () => {
		expect(network.nodes).toEqual([
			{
				key: 'COMMITTEE:gv',
				kind: 'COMMITTEE',
				name: 'Generalversammlung',
				abbreviation: 'GV',
				icon: null,
				sent: 15,
				received: 13
			},
			{
				key: 'COMMITTEE:sr',
				kind: 'COMMITTEE',
				name: 'Sicherheitsrat',
				abbreviation: 'SR',
				icon: null,
				sent: 0,
				received: 8
			},
			{
				key: 'OTHER',
				kind: 'OTHER',
				name: null,
				abbreviation: null,
				icon: null,
				sent: 1,
				received: 0
			},
			{
				key: 'ROLE:press',
				kind: 'ROLE',
				name: 'Presse',
				abbreviation: null,
				icon: 'newspaper',
				sent: 5,
				received: 0
			}
		]);
	});

	it('keeps loops and exact counts, most messages first', () => {
		expect(network.edges).toEqual([
			{ from: 'COMMITTEE:gv', to: 'COMMITTEE:gv', messages: 12 },
			{ from: 'ROLE:press', to: 'COMMITTEE:sr', messages: 5 },
			{ from: 'COMMITTEE:gv', to: 'COMMITTEE:sr', messages: 3 },
			{ from: 'OTHER', to: 'COMMITTEE:gv', messages: 1 }
		]);
	});
});
