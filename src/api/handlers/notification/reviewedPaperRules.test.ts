import { describe, expect, it } from 'vitest';
import { reviewedPaperChannels, REVIEWED_PAPER_DEFAULTS } from '#lib/helpers/reviewedPapers';
import { routineText, webhookRequest } from '#api/handlers/notificationWebhook/webhookRules';
import {
	changesFor,
	changesSince,
	reviewedNoticeOf,
	reviewedWebhookPayloadOf,
	toldByFollow,
	type PaperChange
} from './reviewedPaperRules';

const at = (iso: string) => new Date(iso);

const paper = {
	paperId: 'p1',
	versionId: 'v2',
	conferenceId: 'c1',
	conferenceTitle: 'MUN-SH 2027',
	committeeId: 'gv',
	committeeAbbreviation: 'GV',
	agendaItem: 'Klima',
	type: 'POSITION_PAPER' as const,
	status: 'REVISED' as const,
	version: 2,
	role: null
};

const change = (over: Partial<PaperChange> = {}): PaperChange => ({
	id: 'v2',
	kind: 'VERSION',
	at: at('2026-12-10T12:00:00Z'),
	paper,
	agendaItemId: 'ai1',
	status: 'REVISED',
	byTeam: false,
	actorId: null,
	actorName: null,
	...over
});

describe('reviewedPaperChannels', () => {
	const base = {
		choice: REVIEWED_PAPER_DEFAULTS,
		slackAvailable: true,
		webhook: undefined,
		aiAllowed: true,
		now: at('2026-12-10T12:00:00Z')
	};

	it('tells by mail by default to roles reviewing papers', () => {
		expect(reviewedPaperChannels({ ...base, role: 'REVIEWER' })).toEqual(['EMAIL']);
	});

	it('tells nobody whose role does not review papers', () => {
		expect(reviewedPaperChannels({ ...base, role: 'MEMBER' })).toEqual([]);
	});

	it('uses Slack only with a workspace and a webhook only while it may be called', () => {
		const choice = { email: false, slack: true, digest: true, webhookId: 'w1' };
		const webhook = { disabledAt: null, retryAfter: null };
		expect(reviewedPaperChannels({ ...base, choice, webhook, role: 'REVIEWER' })).toEqual([
			'SLACK',
			'WEBHOOK'
		]);
		expect(
			reviewedPaperChannels({
				...base,
				choice,
				webhook,
				slackAvailable: false,
				aiAllowed: false,
				role: 'REVIEWER'
			})
		).toEqual([]);
	});
});

describe('changesFor', () => {
	const firstReviewAt = new Map([['p1', at('2026-12-09T12:00:00Z')]]);
	const args = { firstReviewAt, userId: 'me', after: at('2026-12-01T00:00:00Z') };

	it('keeps a version handed in after the first review', () => {
		const one = change();
		expect(changesFor({ ...args, changes: [one] })).toEqual([one]);
	});

	it('leaves out what came before the own first review or before `after`', () => {
		const early = change({ at: at('2026-12-09T11:00:00Z') });
		expect(changesFor({ ...args, changes: [early] })).toEqual([]);
		expect(changesFor({ ...args, after: at('2026-12-11T00:00:00Z'), changes: [change()] })).toEqual(
			[]
		);
	});

	it('leaves out papers the member never reviewed', () => {
		const other = change({ paper: { ...paper, paperId: 'p2' } });
		expect(changesFor({ ...args, changes: [other] })).toEqual([]);
	});

	it('leaves out the own review and the own edit', () => {
		const ownReview = change({ kind: 'REVIEW', status: 'ACCEPTED', actorId: 'me' });
		const ownEdit = change({ byTeam: true, status: 'CHANGES_REQUESTED', actorId: 'me' });
		expect(changesFor({ ...args, changes: [ownReview, ownEdit] })).toEqual([]);
	});

	it('keeps team edits and other reviewers’ reviews, not versions the authors only saved', () => {
		const teamEdit = change({ byTeam: true, status: 'CHANGES_REQUESTED', actorId: 'x' });
		const review = change({ kind: 'REVIEW', status: 'ACCEPTED', actorId: 'x' });
		const saved = change({ status: 'CHANGES_REQUESTED' });
		expect(changesFor({ ...args, changes: [teamEdit, review, saved] })).toEqual([teamEdit, review]);
	});
});

describe('toldByFollow', () => {
	const follow = { email: true, slack: false, webhookId: null };

	it('leaves to a follow the versions it tells on that channel', () => {
		expect(
			toldByFollow({ change: change(), paperStatus: 'REVISED', follow, channel: 'EMAIL' })
		).toBe(true);
		expect(
			toldByFollow({ change: change(), paperStatus: 'REVISED', follow, channel: 'SLACK' })
		).toBe(false);
	});

	it('keeps what a follow does not tell: reviews, team edits, papers reviewed meanwhile', () => {
		const review = change({ kind: 'REVIEW', status: 'ACCEPTED' });
		const teamEdit = change({ byTeam: true });
		for (const one of [review, teamEdit]) {
			expect(toldByFollow({ change: one, paperStatus: 'REVISED', follow, channel: 'EMAIL' })).toBe(
				false
			);
		}
		expect(
			toldByFollow({ change: change(), paperStatus: 'ACCEPTED', follow, channel: 'EMAIL' })
		).toBe(false);
		expect(
			toldByFollow({
				change: change(),
				paperStatus: 'REVISED',
				follow: undefined,
				channel: 'EMAIL'
			})
		).toBe(false);
	});
});

describe('changesSince', () => {
	const now = at('2026-12-20T00:00:00Z');

	it('goes a week back at most', () => {
		expect(changesSince({ toldUpTo: null, noticesSince: null, now })).toEqual(
			at('2026-12-13T00:00:00Z')
		);
	});

	it('never before `noticesSince`, so the release tells nothing older', () => {
		const noticesSince = at('2026-12-18T00:00:00Z');
		expect(changesSince({ toldUpTo: null, noticesSince, now })).toEqual(noticesSince);
		expect(changesSince({ toldUpTo: at('2026-12-19T00:00:00Z'), noticesSince, now })).toEqual(
			at('2026-12-19T00:00:00Z')
		);
	});
});

describe('reviewedNoticeOf', () => {
	it('orders the changes and keys the notice by the newest', () => {
		const late = change({ id: 'r1', kind: 'REVIEW', at: at('2026-12-10T13:00:00Z') });
		const early = change();
		expect(reviewedNoticeOf([late, early])).toEqual({
			changes: [early, late],
			toldUpTo: late.at,
			paperIds: ['p1']
		});
		expect(reviewedNoticeOf([])).toBeUndefined();
	});
});

describe('reviewedWebhookPayloadOf', () => {
	const payload = reviewedWebhookPayloadOf({
		conferenceId: 'c1',
		conferenceTitle: 'MUN-SH 2027',
		origin: 'https://delegator.example',
		changes: [
			change({ kind: 'REVIEW', status: 'ACCEPTED', actorId: 'x', actorName: 'Alex Muster' }),
			change({ byTeam: true, actorId: 'y', actorName: 'Kim Beispiel' })
		]
	});

	it('names no person, in the JSON and in a routine’s text', () => {
		const body = webhookRequest({ kind: 'GENERIC', token: 't', payload }).body;
		const text = routineText(payload);
		for (const said of [body, text]) {
			expect(said).not.toContain('Alex');
			expect(said).not.toContain('Kim');
		}
		expect(JSON.parse(body)).toMatchObject({
			event: 'reviewedPapersChanged',
			changes: [
				{ kind: 'REVIEW', statusAfter: 'ACCEPTED', paperId: 'p1' },
				{ kind: 'VERSION', byTeam: true, statusAfter: null }
			]
		});
		expect(text).toContain('https://delegator.example/dashboard/c1/paperhub/p1');
	});
});
