import { describe, expect, it } from 'vitest';
import {
	channelsToTell,
	loadedOnce,
	countsAsTold,
	noticeOf,
	pendingSince,
	pendingVersionOf,
	newestPerPaper,
	papersDue,
	takeBackFrom,
	toldSoFarOf,
	webhookPayloadOf,
	withoutDrafted,
	type PendingVersion
} from './paperNoticeRules';

const at = (iso: string) => new Date(iso);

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
	const now = at('2026-12-01T12:00:00Z');
	const reviewer = {
		role: 'REVIEWER',
		subscriptions: [
			{ agendaItemId: 'climate', email: true, slack: true, webhookId: 'hook' },
			{ agendaItemId: 'water', email: false, slack: false, webhookId: null }
		]
	};
	const webhooks = new Map([['hook', { disabledAt: null, retryAfter: null }]]);
	const base = { member: reviewer, slackAvailable: true, webhooks, aiAllowed: true, now };

	it('tells every followed agenda item in a run, on each channel chosen', () => {
		expect(channelsToTell(base)).toEqual([
			{ agendaItemId: 'climate', channel: 'EMAIL', webhookId: null },
			{ agendaItemId: 'climate', channel: 'SLACK', webhookId: null },
			{ agendaItemId: 'climate', channel: 'WEBHOOK', webhookId: 'hook' }
		]);
	});

	it('tells one agenda item on its submission', () => {
		expect(channelsToTell({ ...base, agendaItemId: 'water' })).toEqual([]);
		expect(channelsToTell({ ...base, agendaItemId: 'climate' })).toHaveLength(3);
	});

	it('leaves out Slack without a workspace', () => {
		expect(channelsToTell({ ...base, slackAvailable: false }).map((one) => one.channel)).toEqual([
			'EMAIL',
			'WEBHOOK'
		]);
	});

	it('calls no webhook where the conference allows no AI, nor one switched off or waiting', () => {
		const channels = (args: Partial<Parameters<typeof channelsToTell>[0]>) =>
			channelsToTell({ ...base, ...args }).map((one) => one.channel);
		expect(channels({ aiAllowed: false })).not.toContain('WEBHOOK');
		expect(
			channels({ webhooks: new Map([['hook', { disabledAt: now, retryAfter: null }]]) })
		).not.toContain('WEBHOOK');
		const later = at('2026-12-01T12:05:00Z');
		expect(
			channels({ webhooks: new Map([['hook', { disabledAt: null, retryAfter: later }]]) })
		).not.toContain('WEBHOOK');
		expect(
			channels({ webhooks: new Map([['hook', { disabledAt: null, retryAfter: now }]]) })
		).toContain('WEBHOOK');
	});

	it('tells nobody who may not review papers', () => {
		expect(channelsToTell({ ...base, member: { ...reviewer, role: 'MEMBER' } })).toEqual([]);
	});
});

describe('withoutDrafted', () => {
	it('leaves out the papers somebody prepares a review draft for', () => {
		const pending = [{ paperId: 'p1' }, { paperId: 'p2' }, { paperId: 'p1' }];
		expect(withoutDrafted({ pending, draftedPaperIds: new Set(['p1']) })).toEqual([
			{ paperId: 'p2' }
		]);
		expect(withoutDrafted({ pending, draftedPaperIds: new Set() })).toEqual(pending);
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
			agendaItem: {
				id: 'climate',
				title: 'Klimaschutz',
				committee: { id: 'ga', abbreviation: 'GV' }
			},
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
				agendaItemId: 'climate',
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

describe('webhookPayloadOf', () => {
	const paper = (paperId: string, version: number): PendingVersion => ({
		paperId,
		versionId: `${paperId}-v${version}`,
		conferenceId: 'c1',
		conferenceTitle: 'MUN-SH',
		committeeId: 'ga',
		agendaItemId: 'climate',
		committeeAbbreviation: 'GV',
		agendaItem: 'Klimaschutz',
		type: 'POSITION_PAPER',
		status: 'SUBMITTED',
		version,
		role: null,
		submittedAt: at('2026-12-01T10:00:00Z')
	});

	it('names the agenda item and links every paper, nothing more', () => {
		expect(
			webhookPayloadOf({
				telling: { conferenceId: 'c1', conferenceTitle: 'MUN-SH 2027', agendaItemId: 'climate' },
				papers: [paper('p1', 1), paper('p2', 3)],
				urlOf: (one) => `https://delegator.example/${one.paperId}`
			})
		).toEqual({
			conferenceId: 'c1',
			conferenceTitle: 'MUN-SH 2027',
			agendaItemId: 'climate',
			agendaItemTitle: 'Klimaschutz',
			committeeAbbreviation: 'GV',
			papers: [
				{ paperId: 'p1', versionId: 'p1-v1', version: 1, url: 'https://delegator.example/p1' },
				{ paperId: 'p2', versionId: 'p2-v3', version: 3, url: 'https://delegator.example/p2' }
			]
		});
	});
});

describe('loadedOnce', () => {
	it('loads at the first use and keeps the result for the later ones', async () => {
		let loads = 0;
		const load = loadedOnce(async () => ++loads);
		expect(await load()).toBe(1);
		expect(await load()).toBe(1);
		expect(loads).toBe(1);
	});

	it('loads again after a failed load', async () => {
		let loads = 0;
		const load = loadedOnce(async () => {
			loads += 1;
			if (loads === 1) throw new Error('unreachable');
			return loads;
		});
		await expect(load()).rejects.toThrow('unreachable');
		expect(await load()).toBe(2);
	});
});
