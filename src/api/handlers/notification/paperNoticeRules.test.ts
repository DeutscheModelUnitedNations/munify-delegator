import { describe, expect, it } from 'vitest';
import {
	channelsToTell,
	countsAsTold,
	noticeOf,
	pendingSince,
	pendingVersionOf,
	newestPerPaper,
	paperChannelsOf,
	papersDue,
	takeBackFrom,
	toldSoFarOf
} from './paperNoticeRules';

const at = (iso: string) => new Date(iso);

describe('paperChannelsOf', () => {
	const chair = {
		userId: 'u1',
		role: 'REVIEWER',
		functions: [
			{ id: 'f-ga', committeeId: 'ga', kind: 'CHAIR' },
			{ id: 'f-ga-2', committeeId: 'ga', kind: 'CONSULTANT' },
			{ id: 'f-sc', committeeId: 'sc', kind: 'CONSULTANT' }
		],
		user: { messageNotificationEmails: true },
		preferences: []
	};

	it('tells nothing right away by default: papers are in the summary', () => {
		expect(paperChannelsOf({ member: chair, slackAvailable: true })).toEqual([]);
	});

	it('names each committee once per channel switched on, Slack only with a workspace', () => {
		const member = {
			...chair,
			preferences: [
				{
					topic: 'COMMITTEE_PAPERS' as const,
					teamFunctionId: 'f-ga',
					channel: 'EMAIL' as const,
					enabled: true
				},
				{
					topic: 'COMMITTEE_PAPERS' as const,
					teamFunctionId: 'f-ga-2',
					channel: 'SLACK' as const,
					enabled: true
				}
			]
		};
		expect(paperChannelsOf({ member, slackAvailable: true })).toEqual([
			{ committeeId: 'ga', channel: 'EMAIL' },
			{ committeeId: 'ga', channel: 'SLACK' }
		]);
		expect(paperChannelsOf({ member, slackAvailable: false })).toEqual([
			{ committeeId: 'ga', channel: 'EMAIL' }
		]);
	});

	it('tells nobody off the paper team', () => {
		const member = {
			...chair,
			role: 'MEMBER',
			preferences: [
				{
					topic: 'COMMITTEE_PAPERS' as const,
					teamFunctionId: 'f-ga',
					channel: 'EMAIL' as const,
					enabled: true
				}
			]
		};
		expect(paperChannelsOf({ member, slackAvailable: true })).toEqual([]);
	});
});

describe('newestPerPaper', () => {
	it('keeps the newest version of each paper, in the order the papers came', () => {
		const versions = [
			{ paperId: 'a', version: 1, submittedAt: at('2026-12-01T10:00:00Z') },
			{ paperId: 'b', version: 1, submittedAt: at('2026-12-01T10:05:00Z') },
			{ paperId: 'a', version: 2, submittedAt: at('2026-12-01T10:10:00Z') }
		];
		expect(newestPerPaper(versions)).toEqual([versions[2], versions[1]]);
	});
});

describe('papersDue', () => {
	const schedule = { delayMinutes: 15, cooldownMinutes: 60 };
	const pending = [
		{ submittedAt: at('2026-12-01T10:00:00Z') },
		{ submittedAt: at('2026-12-01T10:12:00Z') }
	];

	it('waits for nothing without papers', () => {
		expect(
			papersDue({ pending: [], lastToldAt: null, schedule, now: at('2026-12-02T00:00:00Z') })
		).toBe(false);
	});

	it('tells once the oldest waited the delay, the newer ones with it', () => {
		expect(
			papersDue({ pending, lastToldAt: null, schedule, now: at('2026-12-01T10:14:00Z') })
		).toBe(false);
		expect(
			papersDue({ pending, lastToldAt: null, schedule, now: at('2026-12-01T10:15:00Z') })
		).toBe(true);
	});

	it('keeps the pause after the last notification', () => {
		const lastToldAt = at('2026-12-01T09:30:00Z');
		expect(papersDue({ pending, lastToldAt, schedule, now: at('2026-12-01T10:20:00Z') })).toBe(
			false
		);
		expect(papersDue({ pending, lastToldAt, schedule, now: at('2026-12-01T10:30:00Z') })).toBe(
			true
		);
	});
});

describe('countsAsTold and toldSoFarOf', () => {
	const now = at('2026-12-01T12:00:00Z');
	const telling = (status: 'SENDING' | 'SENT' | 'FAILED', extra = {}) => ({
		versionAt: at('2026-12-01T10:00:00Z'),
		toldAt: at('2026-12-01T10:05:00Z'),
		status,
		updatedAt: at('2026-12-01T11:55:00Z'),
		failed: 0,
		...extra
	});

	it('counts what was sent', () => {
		expect(countsAsTold({ telling: telling('SENT'), now })).toBe(true);
	});

	it('tries a failed mail again until it failed three times', () => {
		expect(countsAsTold({ telling: telling('FAILED', { failed: 1 }), now })).toBe(false);
		expect(countsAsTold({ telling: telling('FAILED', { failed: 2 }), now })).toBe(false);
		expect(countsAsTold({ telling: telling('FAILED', { failed: 3 }), now })).toBe(true);
	});

	it('takes a mail on its way as told, but not one a stopped process left behind', () => {
		expect(countsAsTold({ telling: telling('SENDING'), now })).toBe(true);
		const stuck = telling('SENDING', { updatedAt: at('2026-12-01T11:40:00Z') });
		expect(countsAsTold({ telling: stuck, now })).toBe(false);
	});

	it('leaves a failed attempt out, so the version is pending again until a retry is sent', () => {
		const failed = telling('FAILED', { failed: 1, versionAt: at('2026-12-01T11:00:00Z') });
		expect(toldSoFarOf({ tellings: [telling('SENT'), failed], now })).toEqual({
			toldUpTo: at('2026-12-01T10:00:00Z'),
			lastToldAt: at('2026-12-01T10:05:00Z'),
			inFlight: false
		});
		const retried = telling('SENT', {
			versionAt: at('2026-12-01T11:00:00Z'),
			toldAt: at('2026-12-01T11:30:00Z')
		});
		expect(toldSoFarOf({ tellings: [telling('SENT'), failed, retried], now })).toEqual({
			toldUpTo: at('2026-12-01T11:00:00Z'),
			lastToldAt: at('2026-12-01T11:30:00Z'),
			inFlight: false
		});
	});

	it('knows nothing told without a log', () => {
		expect(toldSoFarOf({ tellings: [], now })).toEqual({
			toldUpTo: null,
			lastToldAt: null,
			inFlight: false
		});
	});

	it('holds new notifications back while one is on its way, so a failure cannot be skipped', () => {
		// A is on its way: B waits, and should A fail, A and B go out together
		expect(toldSoFarOf({ tellings: [telling('SENDING')], now }).inFlight).toBe(true);
		const failedA = telling('FAILED', { failed: 1 });
		expect(toldSoFarOf({ tellings: [failedA], now })).toEqual({
			toldUpTo: null,
			lastToldAt: null,
			inFlight: false
		});
		// one a stopped process left behind holds nothing back
		const stuck = telling('SENDING', { updatedAt: at('2026-12-01T11:40:00Z') });
		expect(toldSoFarOf({ tellings: [stuck], now }).inFlight).toBe(false);
	});
});

describe('takeBackFrom', () => {
	const claims = [
		{ id: 'earlier', createdAt: at('2026-12-01T09:00:00Z') },
		{ id: 'a', createdAt: at('2026-12-01T10:00:00Z') },
		// B was claimed and sent while A was still on its way
		{ id: 'b', createdAt: at('2026-12-01T10:00:02Z') }
	];

	it('takes back a failed Slack message and what was claimed after it, not what came before', () => {
		expect(takeBackFrom({ failedId: 'a', claims })).toEqual(['a', 'b']);
		expect(takeBackFrom({ failedId: 'b', claims })).toEqual(['b']);
	});

	it('takes back the failed one alone when it is no longer listed', () => {
		expect(takeBackFrom({ failedId: 'gone', claims })).toEqual(['gone']);
	});
});

describe('pendingSince', () => {
	const now = at('2026-12-01T12:00:00Z');

	it('starts after the newest version told', () => {
		expect(pendingSince({ toldUpTo: at('2026-11-30T09:00:00Z'), now })).toEqual(
			at('2026-11-30T09:00:00Z')
		);
	});

	it('looks a week back at most', () => {
		expect(pendingSince({ toldUpTo: null, now })).toEqual(at('2026-11-24T12:00:00Z'));
		expect(pendingSince({ toldUpTo: at('2026-10-01T00:00:00Z'), now })).toEqual(
			at('2026-11-24T12:00:00Z')
		);
	});
});

describe('noticeOf', () => {
	it('names the newest version of each paper and keys by the newest of all', () => {
		const pending = [
			{ paperId: 'a', versionId: 'a1', submittedAt: at('2026-12-01T10:00:00Z') },
			{ paperId: 'b', versionId: 'b1', submittedAt: at('2026-12-01T10:05:00Z') },
			{ paperId: 'a', versionId: 'a2', submittedAt: at('2026-12-01T10:10:00Z') }
		];
		expect(noticeOf(pending)).toEqual({
			papers: [pending[2], pending[1]],
			newestVersionId: 'a2'
		});
	});

	it('is nothing without pending versions', () => {
		expect(noticeOf([])).toBeUndefined();
	});
});

describe('channelsToTell', () => {
	const member = {
		userId: 'u1',
		role: 'REVIEWER',
		functions: [
			{ id: 'f-ga', committeeId: 'ga', kind: 'CHAIR' },
			{ id: 'f-sc', committeeId: 'sc', kind: 'CHAIR' }
		],
		user: { messageNotificationEmails: true },
		preferences: ['f-ga', 'f-sc'].map((teamFunctionId) => ({
			topic: 'COMMITTEE_PAPERS' as const,
			teamFunctionId,
			channel: 'EMAIL' as const,
			enabled: true
		}))
	};

	it('tells every committee in a run, one committee on its submission', () => {
		expect(channelsToTell({ member, slackAvailable: false })).toEqual([
			{ committeeId: 'ga', channel: 'EMAIL' },
			{ committeeId: 'sc', channel: 'EMAIL' }
		]);
		expect(channelsToTell({ member, slackAvailable: false, committeeId: 'sc' })).toEqual([
			{ committeeId: 'sc', channel: 'EMAIL' }
		]);
	});
});

describe('pendingVersionOf', () => {
	const version = {
		id: 'v2',
		version: 2,
		status: 'REVISED' as const,
		createdAt: at('2026-12-01T10:00:00Z'),
		paper: {
			id: 'p1',
			type: 'POSITION_PAPER' as const,
			agendaItem: { title: 'Klimaschutz', committee: { id: 'ga', abbreviation: 'GV' } },
			delegation: {
				conferenceId: 'c1',
				assignedRole: { id: 'r1', kind: 'NATION' as const, name: null, nationAlpha3Code: 'FRA' }
			}
		}
	};

	it('describes a version the way its notification names it', () => {
		expect(pendingVersionOf({ version, conferenceTitle: 'MUN-SH' })).toEqual([
			{
				paperId: 'p1',
				versionId: 'v2',
				conferenceId: 'c1',
				conferenceTitle: 'MUN-SH',
				committeeId: 'ga',
				committeeAbbreviation: 'GV',
				agendaItem: 'Klimaschutz',
				type: 'POSITION_PAPER',
				status: 'REVISED',
				version: 2,
				role: version.paper.delegation.assignedRole,
				submittedAt: version.createdAt
			}
		]);
	});

	it('leaves out a paper on no committee', () => {
		const loose = { ...version, paper: { ...version.paper, agendaItem: null } };
		expect(pendingVersionOf({ version: loose, conferenceTitle: 'MUN-SH' })).toEqual([]);
	});
});
