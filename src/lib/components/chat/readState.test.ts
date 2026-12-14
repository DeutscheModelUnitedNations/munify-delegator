import { describe, expect, test } from 'vitest';
import { m } from '#lib/paraglide/messages';
import {
	keptByStatus,
	latestFromOthers,
	listStatus,
	marksReadInList,
	readsAsInbox,
	TEAM_STATUS_ICON,
	teamStatusLabel,
	unreadInGroups
} from './readState';

describe('readState', () => {
	test('the team reads a team chat as its inbox, a group for itself', () => {
		expect(readsAsInbox({ side: 'TEAM', kind: 'TEAM' })).toBe(true);
		expect(readsAsInbox({ side: 'TEAM', kind: 'COMMITTEE' })).toBe(false);
		expect(readsAsInbox({ side: 'PARTICIPANT', kind: 'TEAM' })).toBe(false);
	});

	test('the list marks read or unread a participant’s chats and every group, not an inbox’s chat', () => {
		expect(marksReadInList({ side: 'PARTICIPANT', kind: 'TEAM' })).toBe(true);
		expect(marksReadInList({ side: 'PARTICIPANT', kind: 'DIRECT' })).toBe(true);
		expect(marksReadInList({ side: 'TEAM', kind: 'ROLE' })).toBe(true);
		expect(marksReadInList({ side: 'TEAM', kind: 'TEAM' })).toBe(false);
		expect(marksReadInList({ side: 'REVIEW', kind: 'DIRECT' })).toBe(false);
		// the open chat is marked in its thread, which keeps it unread
		expect(marksReadInList({ side: 'PARTICIPANT', kind: 'DIRECT', open: true })).toBe(false);
	});

	test('counts what is unread in the groups the caller is in', () => {
		expect(
			unreadInGroups([
				{ kind: 'DELEGATION', side: 'PARTICIPANT', unreadCount: 2 },
				{ kind: 'COMMITTEE', side: 'TEAM', unreadCount: 3 },
				{ kind: 'ROLE', side: 'REVIEW', unreadCount: 5 },
				{ kind: 'TEAM', side: 'TEAM', unreadCount: 7 },
				{ kind: 'DIRECT', side: 'PARTICIPANT', unreadCount: 1 }
			])
		).toBe(5);
	});

	test('an inbox’s list shows what is not finished yet', () => {
		expect(listStatus({ side: 'TEAM', kind: 'TEAM', teamStatus: 'SEEN' })).toBe('SEEN');
		expect(listStatus({ side: 'TEAM', kind: 'TEAM', teamStatus: 'IN_PROGRESS' })).toBe(
			'IN_PROGRESS'
		);
		expect(listStatus({ side: 'TEAM', kind: 'TEAM', teamStatus: 'DONE' })).toBeNull();
		expect(listStatus({ side: 'PARTICIPANT', kind: 'TEAM', teamStatus: 'SEEN' })).toBeNull();
	});

	describe('keptByStatus', () => {
		const chat = (
			kind: 'TEAM' | 'COMMITTEE',
			unreadCount: number,
			teamStatus: 'SEEN' | 'IN_PROGRESS' | 'DONE' | 'ANSWERED' | null
		) => ({ kind, unreadCount, teamStatus });

		test('all keeps everything', () => {
			expect(keptByStatus({ chat: chat('TEAM', 0, 'DONE'), filter: 'ALL' })).toBe(true);
		});

		test('open keeps what is unread or not finished', () => {
			expect(keptByStatus({ chat: chat('TEAM', 1, 'ANSWERED'), filter: 'OPEN' })).toBe(true);
			expect(keptByStatus({ chat: chat('TEAM', 0, null), filter: 'OPEN' })).toBe(true);
			expect(keptByStatus({ chat: chat('TEAM', 0, 'SEEN'), filter: 'OPEN' })).toBe(true);
			expect(keptByStatus({ chat: chat('TEAM', 0, 'IN_PROGRESS'), filter: 'OPEN' })).toBe(true);
			expect(keptByStatus({ chat: chat('TEAM', 0, 'DONE'), filter: 'OPEN' })).toBe(false);
			expect(keptByStatus({ chat: chat('TEAM', 0, 'ANSWERED'), filter: 'OPEN' })).toBe(false);
			expect(keptByStatus({ chat: chat('COMMITTEE', 0, null), filter: 'OPEN' })).toBe(false);
			expect(keptByStatus({ chat: chat('COMMITTEE', 2, null), filter: 'OPEN' })).toBe(true);
		});

		test('in progress keeps what somebody works on', () => {
			expect(keptByStatus({ chat: chat('TEAM', 0, 'IN_PROGRESS'), filter: 'IN_PROGRESS' })).toBe(
				true
			);
			expect(keptByStatus({ chat: chat('TEAM', 3, 'SEEN'), filter: 'IN_PROGRESS' })).toBe(false);
		});
	});

	test('the unread line moves to the latest message of the other side', () => {
		const messages = [
			{ id: 'a', own: false },
			{ id: 'b', own: false },
			{ id: 'c', own: true }
		];
		expect(latestFromOthers({ messages, standsOnOwn: (message) => message.own })).toBe('b');
		expect(
			latestFromOthers({ messages: messages.slice(2), standsOnOwn: (message) => message.own })
		).toBeUndefined();
	});

	test('each team status has its own label and icon', () => {
		expect(teamStatusLabel('SEEN')).toBe(m.chatTeamStatusSeen());
		expect(teamStatusLabel('IN_PROGRESS')).toBe(m.chatTeamStatusInProgress());
		expect(teamStatusLabel('DONE')).toBe(m.chatTeamStatusDone());
		expect(teamStatusLabel('ANSWERED')).toBe(m.chatTeamStatusAnswered());
		expect(new Set(Object.values(TEAM_STATUS_ICON)).size).toBe(4);
	});
});
