import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/env/private', () => ({ SLACK_API_URL: 'https://slack.test/api' }));

import {
	DIGEST_REVIEWED_PAPERS_LISTED,
	digestEntriesOf,
	digestLine,
	digestItems,
	digestSlackText,
	dueDigests,
	followedItemsByMember,
	sectionsByMail,
	slackRoutes,
	type DigestMember,
	type DigestSection
} from './digestEntries';

const at = (iso: string) => new Date(iso);

const member: DigestMember = {
	id: 'tm1',
	userId: 'u1',
	role: 'PARTICIPANT_CARE',
	functions: [
		{ id: 'f-ga', committeeId: 'ga', kind: 'CHAIR', committee: { abbreviation: 'GV' } },
		{ id: 'f-ga-2', committeeId: 'ga', kind: 'CONSULTANT', committee: { abbreviation: 'GV' } }
	]
};
const inboxes = [
	{
		inbox: 'PARTICIPANT_CARE' as const,
		committeeId: null,
		trustedUserId: null,
		messages: 4,
		chats: 2
	},
	{ inbox: 'CHAIR' as const, committeeId: 'ga', trustedUserId: null, messages: 1, chats: 1 },
	// another committee's
	{ inbox: 'CHAIR' as const, committeeId: 'sc', trustedUserId: null, messages: 9, chats: 3 }
];
const papers = [
	{
		committeeId: 'ga',
		agendaItemId: 'climate',
		paperId: 'p1',
		handedInAt: at('2026-11-28T10:00:00Z')
	},
	{
		committeeId: 'ga',
		agendaItemId: 'water',
		paperId: 'p2',
		handedInAt: at('2026-11-30T10:00:00Z')
	},
	{
		committeeId: 'sc',
		agendaItemId: 'peace',
		paperId: 'p3',
		handedInAt: at('2026-11-30T10:00:00Z')
	}
];
const groups = [
	{
		teamMemberId: 'tm1',
		kind: 'COMMITTEE' as const,
		committeeId: 'ga',
		roleId: null,
		messages: 3
	},
	// somebody else's reading
	{
		teamMemberId: 'tm2',
		kind: 'COMMITTEE' as const,
		committeeId: 'ga',
		roleId: null,
		messages: 7
	}
];

describe('digestEntriesOf', () => {
	it("lists what waits in the member's inboxes, groups, committees and reports", () => {
		const entries = digestEntriesOf({
			member: { ...member, role: 'PROJECT_MANAGEMENT' },
			preferences: [],
			inboxes,
			groups,
			papers,
			openReports: 2,
			since: at('2026-11-29T00:00:00Z'),
			until: at('2026-12-01T00:00:00Z')
		});
		expect(entries).toEqual([
			{
				kind: 'inbox',
				label: {
					topic: 'PARTICIPANT_CARE',
					functionKind: null,
					committeeAbbreviation: null,
					roleName: null
				},
				messages: 4,
				chats: 2
			},
			{
				kind: 'inbox',
				label: {
					topic: 'COMMITTEE_INBOX',
					functionKind: 'CHAIR',
					committeeAbbreviation: 'GV',
					roleName: null
				},
				messages: 1,
				chats: 1
			},
			{
				kind: 'group',
				label: {
					topic: 'CHAT_GROUP',
					functionKind: 'CHAIR',
					committeeAbbreviation: 'GV',
					roleName: null
				},
				messages: 3
			},
			{ kind: 'papers', committeeAbbreviation: 'GV', waiting: 2, fresh: 1 },
			{ kind: 'reports', open: 2 }
		]);
	});

	it('leaves out the topics switched out of the summary', () => {
		const entries = digestEntriesOf({
			member,
			preferences: [
				{ topic: 'PARTICIPANT_CARE', teamFunctionId: null, channel: 'DIGEST', enabled: false },
				{ topic: 'CHAT_REPORT', teamFunctionId: null, channel: 'DIGEST', enabled: false },
				{ topic: 'CHAT_GROUP', teamFunctionId: 'f-ga', channel: 'DIGEST', enabled: false },
				{ topic: 'COMMITTEE_PAPERS', teamFunctionId: 'f-ga', channel: 'DIGEST', enabled: false },
				{ topic: 'COMMITTEE_PAPERS', teamFunctionId: 'f-ga-2', channel: 'DIGEST', enabled: false }
			],
			inboxes,
			groups,
			papers,
			openReports: 2,
			since: null,
			until: at('2026-12-01T00:00:00Z')
		});
		// the group is in the summary by the consultant function too
		expect(entries.map((entry) => entry.kind)).toEqual(['inbox', 'group']);
	});

	it('lists no papers for somebody off the paper team', () => {
		const entries = digestEntriesOf({
			member: { ...member, role: 'MEMBER' },
			preferences: [],
			inboxes: [],
			groups: [],
			papers,
			openReports: 0,
			since: null,
			until: at('2026-12-01T00:00:00Z')
		});
		expect(entries).toEqual([]);
	});

	it('counts as new only what came after the last summary and up to this one', () => {
		const entries = digestEntriesOf({
			member: { ...member, role: 'PROJECT_MANAGEMENT' },
			preferences: [],
			inboxes: [],
			groups: [],
			papers,
			openReports: 0,
			since: at('2026-11-27T00:00:00Z'),
			// p2 came while this summary was put together: the next one's news
			until: at('2026-11-29T00:00:00Z')
		});
		expect(entries).toContainEqual({
			kind: 'papers',
			committeeAbbreviation: 'GV',
			waiting: 2,
			fresh: 1
		});
	});

	it('lists the changed papers the member reviewed on their own line, not again in the committee', () => {
		const changed = { paperId: 'p1', describe: () => 'Position paper' };
		const entries = digestEntriesOf({
			member: { ...member, role: 'PROJECT_MANAGEMENT', changedReviewedPapers: [changed] },
			preferences: [],
			inboxes: [],
			groups: [],
			papers,
			openReports: 0,
			since: at('2026-11-27T00:00:00Z'),
			until: at('2026-12-01T00:00:00Z')
		});
		expect(entries).toContainEqual({ kind: 'reviewedPapers', papers: [changed] });
		expect(entries).toContainEqual(
			expect.objectContaining({ kind: 'papers', committeeAbbreviation: 'GV', waiting: 1 })
		);
	});

	it('lists the agenda items followed outside the own committees, each paper once', () => {
		const entries = digestEntriesOf({
			member: {
				...member,
				role: 'REVIEWER',
				followedAgendaItems: [
					// in the own committee: already in its line
					{
						agendaItemId: 'climate',
						title: 'Klima',
						committeeId: 'ga',
						committeeAbbreviation: 'GV'
					},
					{
						agendaItemId: 'peace',
						title: 'Frieden',
						committeeId: 'sc',
						committeeAbbreviation: 'SR'
					}
				]
			},
			preferences: [],
			inboxes: [],
			groups: [],
			papers,
			openReports: 0,
			since: at('2026-11-29T00:00:00Z'),
			until: at('2026-12-01T00:00:00Z')
		});
		expect(entries).toEqual([
			{ kind: 'papers', committeeAbbreviation: 'GV', waiting: 2, fresh: 1 },
			{
				kind: 'agendaItemPapers',
				agendaItemTitle: 'Frieden',
				committeeAbbreviation: 'SR',
				waiting: 1,
				fresh: 1
			}
		]);
	});

	it('is empty when nothing waits', () => {
		expect(
			digestEntriesOf({
				member,
				preferences: [],
				inboxes: [],
				groups: [],
				papers: [],
				openReports: 0,
				since: null,
				until: at('2026-12-01T00:00:00Z')
			})
		).toEqual([]);
	});
});

describe('digestLine', () => {
	it('names each kind of entry with its counts', () => {
		const label = {
			topic: 'PARTICIPANT_CARE' as const,
			functionKind: null,
			committeeAbbreviation: null,
			roleName: null
		};
		expect(digestLine({ kind: 'inbox', label, messages: 4, chats: 2 })).toMatch(/4.*2/);
		expect(digestLine({ kind: 'group', label, messages: 3 })).toContain('3');
		expect(
			digestLine({ kind: 'papers', committeeAbbreviation: 'GV', waiting: 5, fresh: 2 })
		).toMatch(/GV.*5.*2/);
		expect(
			digestLine({
				kind: 'agendaItemPapers',
				agendaItemTitle: 'Frieden',
				committeeAbbreviation: 'SR',
				waiting: 3,
				fresh: 1
			})
		).toMatch(/Frieden.*SR.*3.*1/);
		const papers = ['p1', 'p2'].map((paperId) => ({ paperId, describe: () => paperId }));
		expect(digestLine({ kind: 'reviewedPapers', papers })).toContain('2');
		expect(digestLine({ kind: 'reports', open: 7 })).toContain('7');
	});
});

const section = (conferenceId: string): DigestSection => ({
	conferenceId,
	conferenceTitle: conferenceId,
	entries: [{ kind: 'reports', open: 1 }]
});

describe('slackRoutes', () => {
	it('groups sections per workspace, in order, and keeps those without one apart', () => {
		const sections = [section('a'), section('b'), section('c'), section('d')];
		const workspaces: Record<string, { id: string } | undefined> = {
			a: { id: 'w1' },
			b: undefined,
			c: { id: 'w2' },
			d: { id: 'w1' }
		};
		const routes = slackRoutes({ sections, workspaceOf: (id) => workspaces[id] });
		expect(
			routes.byWorkspace.map((route) => [
				route.workspace.id,
				route.sections.map((one) => one.conferenceId)
			])
		).toEqual([
			['w1', ['a', 'd']],
			['w2', ['c']]
		]);
		expect(routes.unreachable.map((one) => one.conferenceId)).toEqual(['b']);
	});
});

describe('sectionsByMail', () => {
	const sections = [section('a'), section('b'), section('c')];

	it('mails everything when the member wants it by mail', () => {
		expect(sectionsByMail({ sections, byMail: true, missed: [] })).toEqual(sections);
	});

	it('else mails what Slack could not carry, in the order of the conferences', () => {
		const missed = [sections[2], sections[0]].filter((one) => one !== undefined);
		expect(
			sectionsByMail({ sections, byMail: false, missed }).map((one) => one.conferenceId)
		).toEqual(['a', 'c']);
		expect(sectionsByMail({ sections, byMail: false, missed: [] })).toEqual([]);
	});
});

describe('dueDigests', () => {
	it('lists the users whose summary is due, and nobody without a schedule or a summary', () => {
		type Schedule = { digestIntervalDays: number | null; digestHour: number; lastDigestAt: null };
		const schedule: Schedule = { digestIntervalDays: 1, digestHour: 8, lastDigestAt: null };
		const byUser = new Map([
			['due', ['m1']],
			['off', ['m2']],
			['unknown', ['m3']]
		]);
		const schedules = new Map<string, Schedule>([
			['due', schedule],
			['off', { ...schedule, digestIntervalDays: null }]
		]);
		expect(dueDigests({ byUser, schedules, now: at('2026-12-01T12:00:00Z') })).toEqual([
			{ userId: 'due', memberships: ['m1'], schedule }
		]);
	});
});

describe('followedItemsByMember', () => {
	it('gives each member the agenda items they follow, leaving out ones that are gone', () => {
		const byMember = followedItemsByMember({
			subscriptions: [
				{ teamMemberId: 'tm1', agendaItemId: 'climate' },
				{ teamMemberId: 'tm1', agendaItemId: 'cyber' },
				{ teamMemberId: 'tm2', agendaItemId: 'climate' },
				{ teamMemberId: 'tm3', agendaItemId: 'gone' }
			],
			items: [
				{
					id: 'climate',
					title: 'Klimaschutz',
					committeeId: 'ga',
					committee: { abbreviation: 'GV' }
				},
				{ id: 'cyber', title: 'Cyber', committeeId: 'sc', committee: null }
			]
		});
		expect(byMember.get('tm1')).toEqual([
			{
				agendaItemId: 'climate',
				title: 'Klimaschutz',
				committeeId: 'ga',
				committeeAbbreviation: 'GV'
			},
			{ agendaItemId: 'cyber', title: 'Cyber', committeeId: 'sc', committeeAbbreviation: '' }
		]);
		expect(byMember.get('tm2')).toHaveLength(1);
		expect(byMember.has('tm3')).toBe(false);
	});
});

describe('digestSlackText', () => {
	const sections: DigestSection[] = [
		{
			conferenceId: 'c1',
			conferenceTitle: 'MUN <SH>',
			entries: [{ kind: 'reports', open: 2 }]
		}
	];

	it('ends with a link to the notification settings', () => {
		const text = digestSlackText({ sections, origin: 'https://app.test', test: false });
		const lines = text.split('\n');
		expect(lines.at(-1)).toContain('<https://app.test/my-account/notifications|');
		expect(text).toContain('<https://app.test/dashboard/c1|');
		expect(text).toContain('*MUN &lt;SH&gt;*');
	});
});

describe('the papers the member reviewed', () => {
	const entry = {
		kind: 'reviewedPapers' as const,
		papers: [
			{
				paperId: 'p1',
				describe: (escape = (text: string) => text) => escape('GA <Klima>')
			}
		]
	};

	it('link to the section and to each paper in the mail', () => {
		const items = digestItems({
			entry,
			origin: 'https://app.test',
			conferenceId: 'c1',
			prefix: 'MUN: '
		});
		expect(items).toEqual([
			{
				text: expect.stringMatching(/^MUN: /),
				url: 'https://app.test/dashboard/c1/paperhub?view=team#reviewed-by-me',
				items: [{ text: 'GA <Klima>', url: 'https://app.test/dashboard/c1/paperhub/p1' }]
			}
		]);
	});

	it('keep other entries a plain line', () => {
		expect(
			digestItems({
				entry: { kind: 'reports', open: 2 },
				origin: 'https://app.test',
				conferenceId: 'c1'
			})
		).toEqual([expect.any(String)]);
	});

	it('link to the section and to each paper on Slack, escaped', () => {
		const text = digestSlackText({
			sections: [{ conferenceId: 'c1', conferenceTitle: 'MUN', entries: [entry] }],
			origin: 'https://app.test',
			test: false
		});
		expect(text).toContain('• <https://app.test/dashboard/c1/paperhub?view=team#reviewed-by-me|');
		expect(text).toContain('◦ <https://app.test/dashboard/c1/paperhub/p1|GA &lt;Klima&gt;>');
	});

	it('list only the first papers and lead to the section for the rest', () => {
		const many = {
			kind: 'reviewedPapers' as const,
			papers: Array.from({ length: DIGEST_REVIEWED_PAPERS_LISTED + 3 }, (_, i) => ({
				paperId: `p${i}`,
				describe: () => `Paper ${i}`
			}))
		};
		const items = digestItems({ entry: many, origin: 'https://app.test', conferenceId: 'c1' });
		const [section] = items;
		const papers = typeof section === 'string' ? [] : (section?.items ?? []);
		expect(papers).toHaveLength(DIGEST_REVIEWED_PAPERS_LISTED + 1);
		expect(papers.at(-1)).toEqual({
			text: expect.stringContaining('3'),
			url: 'https://app.test/dashboard/c1/paperhub?view=team#reviewed-by-me'
		});
		const text = digestSlackText({
			sections: [{ conferenceId: 'c1', conferenceTitle: 'MUN', entries: [many] }],
			origin: 'https://app.test',
			test: false
		});
		expect(text).not.toContain(`Paper ${DIGEST_REVIEWED_PAPERS_LISTED}`);
		expect(text.split('\n').filter((line) => line.includes('◦'))).toHaveLength(
			DIGEST_REVIEWED_PAPERS_LISTED + 1
		);
	});
});
