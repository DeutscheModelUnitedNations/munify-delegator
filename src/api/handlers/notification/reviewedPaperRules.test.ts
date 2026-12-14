import { describe, expect, it } from 'vitest';
import { reviewedPaperChannels, REVIEWED_PAPER_DEFAULTS } from '#lib/helpers/reviewedPapers';
import { routineText, webhookRequest } from '#api/handlers/notificationWebhook/webhookRules';
import {
	changedPapers,
	reviewedPapersUrl,
	changesFor,
	changesSince,
	noticeWebhookId,
	summarySince,
	paperChangesOf,
	reviewerMembersOf,
	reviewersOf,
	waitingChanges,
	type LoadedPaper,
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

describe('reviewersOf', () => {
	it('groups the papers per member, leaving out roles that do not review', () => {
		const reviewers = reviewersOf([
			{
				team_member_id: 't1',
				user_id: 'u1',
				role: 'REVIEWER',
				paper_id: 'p1',
				first_review_at: '100'
			},
			{
				team_member_id: 't1',
				user_id: 'u1',
				role: 'REVIEWER',
				paper_id: 'p2',
				first_review_at: '200'
			},
			{
				team_member_id: 't2',
				user_id: 'u2',
				role: 'MEMBER',
				paper_id: 'p1',
				first_review_at: '100'
			}
		]);
		expect(reviewers).toHaveLength(1);
		expect(reviewers[0]).toMatchObject({ id: 't1', userId: 'u1', role: 'REVIEWER' });
		expect(reviewers[0]?.firstReviewAt.get('p2')).toEqual(new Date(200_000));
	});
});

describe('reviewerMembersOf', () => {
	const reviewer = { id: 't1', userId: 'u1', role: 'REVIEWER', firstReviewAt: new Map() };
	const follow = {
		teamMemberId: 't1',
		agendaItemId: 'ai1',
		email: true,
		slack: false,
		webhookId: null
	};

	it('joins user, schedule, choice and own follows; defaults without a setting', () => {
		const [member] = reviewerMembersOf({
			reviewers: [reviewer],
			users: [{ id: 'u1' }],
			settings: [],
			schedules: new Map([['u1', { delayMinutes: 0 }]]),
			follows: [follow, { ...follow, teamMemberId: 't9', agendaItemId: 'ai9' }]
		});
		expect(member?.choice).toEqual(REVIEWED_PAPER_DEFAULTS);
		expect(member?.noticesSince).toBeNull();
		expect([...(member?.follows.keys() ?? [])]).toEqual(['ai1']);
	});

	it('takes the stored choice and leaves out members without user or schedule', () => {
		const since = at('2026-12-01T00:00:00Z');
		const setting = {
			userId: 'u1',
			email: false,
			slack: true,
			digest: false,
			webhookId: null,
			noticesSince: since
		};
		const members = reviewerMembersOf({
			reviewers: [reviewer, { ...reviewer, id: 't2', userId: 'u2' }],
			users: [{ id: 'u1' }, { id: 'u2' }],
			settings: [setting],
			schedules: new Map([['u1', 1]]),
			follows: []
		});
		expect(members.map((member) => member.id)).toEqual(['t1']);
		expect(members[0]?.choice).toBe(setting);
		expect(members[0]?.noticesSince).toBe(since);
	});
});

const loaded = (over: Partial<LoadedPaper> = {}): LoadedPaper => ({
	id: 'p1',
	type: 'POSITION_PAPER',
	agendaItem: { id: 'ai1', title: 'Klima', committee: { id: 'gv', abbreviation: 'GV' } },
	delegation: { conferenceId: 'c1' },
	versions: [
		{
			id: 'v1',
			version: 1,
			status: 'SUBMITTED',
			createdAt: at('2026-12-01T12:00:00Z'),
			editedByTeam: false,
			editedByUserId: null,
			editedBy: null,
			reviews: [
				{
					id: 'r1',
					createdAt: at('2026-12-05T12:00:00Z'),
					statusAfter: 'CHANGES_REQUESTED',
					reviewerId: 'u2',
					reviewer: { givenName: 'rita', familyName: 'reviewer' }
				}
			]
		},
		{
			id: 'v2',
			version: 2,
			status: 'REVISED',
			createdAt: at('2026-12-06T12:00:00Z'),
			editedByTeam: true,
			editedByUserId: 'u3',
			editedBy: null,
			reviews: []
		}
	],
	...over
});

describe('paperChangesOf', () => {
	it('names versions after `after` and every loaded review', () => {
		const changes = paperChangesOf({
			papers: [loaded()],
			after: at('2026-12-02T00:00:00Z'),
			conferenceTitle: 'MUN-SH'
		});
		expect(changes.map((one) => [one.kind, one.id])).toEqual([
			['REVIEW', 'r1'],
			['VERSION', 'v2']
		]);
		const [review, version] = changes;
		expect(review?.status).toBe('CHANGES_REQUESTED');
		expect(review?.actorName).toMatch(/Rita/);
		expect(review?.paper).toMatchObject({ committeeAbbreviation: 'GV', version: 1, role: null });
		expect(version).toMatchObject({ byTeam: true, actorId: 'u3', actorName: null });
	});

	it('leaves out papers on no agenda item', () => {
		expect(
			paperChangesOf({
				papers: [loaded({ agendaItem: null })],
				after: at('2026-01-01T00:00:00Z'),
				conferenceTitle: ''
			})
		).toEqual([]);
	});
});

describe('waitingChanges', () => {
	const member = {
		userId: 'u1',
		firstReviewAt: new Map([['p1', at('2026-12-01T00:00:00Z')]]),
		follows: new Map([['ai1', { email: true, slack: false, webhookId: null }]])
	};
	const later = change({ id: 'r9', kind: 'REVIEW', at: at('2026-12-11T12:00:00Z') });
	const known = {
		changes: [later, change()],
		statusOf: new Map([['p1', 'REVISED' as const]]),
		drafted: new Set<string>()
	};
	const after = at('2026-12-02T00:00:00Z');

	it('leaves a version to the follow on its channel, oldest first otherwise', () => {
		expect(waitingChanges({ member, channel: 'EMAIL', known, after }).map((one) => one.id)).toEqual(
			['r9']
		);
		expect(waitingChanges({ member, channel: 'SLACK', known, after }).map((one) => one.id)).toEqual(
			['v2', 'r9']
		);
	});

	it('gives a webhook nothing on a paper with a review draft', () => {
		const drafted = { ...known, drafted: new Set(['p1']) };
		expect(waitingChanges({ member, channel: 'WEBHOOK', known: drafted, after })).toEqual([]);
		expect(waitingChanges({ member, channel: 'WEBHOOK', known, after })).toHaveLength(2);
	});
});

describe('changedPapers', () => {
	it('names each paper once, as its newest change describes it, up to `until`', () => {
		const reviewer = { userId: 'u1', firstReviewAt: new Map([['p1', at('2026-12-01T00:00:00Z')]]) };
		const changes = [
			change(),
			change({ id: 'r1', kind: 'REVIEW' }),
			change({ id: 'r2', kind: 'REVIEW', at: at('2026-12-20T00:00:00Z') })
		];
		const papers = changedPapers({
			changes,
			reviewer,
			after: at('2026-12-02T00:00:00Z'),
			until: at('2026-12-11T00:00:00Z')
		});
		expect(papers.map((paper) => paper.paperId)).toEqual(['p1']);
		const newer = changedPapers({
			changes: [
				...changes,
				change({ id: 'v3', at: at('2026-12-10T13:00:00Z'), paper: { ...paper, version: 3 } })
			],
			reviewer,
			after: at('2026-12-02T00:00:00Z'),
			until: at('2026-12-11T00:00:00Z')
		});
		expect(newer.map((one) => one.version)).toEqual([3]);
		expect(
			changedPapers({
				changes,
				reviewer,
				after: at('2026-12-02T00:00:00Z'),
				until: at('2026-12-03T00:00:00Z')
			})
		).toEqual([]);
	});
});

describe('reviewedPapersUrl', () => {
	it('opens the team view of the paper hub at the section', () => {
		expect(reviewedPapersUrl({ origin: 'https://app.test', conferenceId: 'c1' })).toBe(
			'https://app.test/dashboard/c1/paperhub?view=team#reviewed-by-me'
		);
	});
});

describe('noticeWebhookId', () => {
	it('names the webhook on the webhook channel only', () => {
		expect(noticeWebhookId({ channel: 'WEBHOOK', webhook: { id: 'w1' } })).toBe('w1');
		expect(noticeWebhookId({ channel: 'WEBHOOK', webhook: undefined })).toBeNull();
		expect(noticeWebhookId({ channel: 'EMAIL', webhook: { id: 'w1' } })).toBeNull();
	});
});

describe('summarySince', () => {
	const until = at('2026-12-11T08:00:00Z');
	const since = at('2026-12-10T08:00:00Z');

	it('counts from the last summary with the defaults', () => {
		expect(summarySince({ setting: undefined, since, until })).toEqual(since);
	});

	it('never before noticesSince, and not at all with the summary off', () => {
		const later = at('2026-12-10T20:00:00Z');
		const setting = { ...REVIEWED_PAPER_DEFAULTS, noticesSince: later };
		expect(summarySince({ setting, since, until })).toEqual(later);
		expect(summarySince({ setting: { ...setting, digest: false }, since, until })).toBeUndefined();
	});
});
