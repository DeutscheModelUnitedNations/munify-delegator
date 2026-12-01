import { describe, expect, it } from 'vitest';
import { newestPerPaper, paperChannelsOf, papersDue } from './paperNoticeRules';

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
