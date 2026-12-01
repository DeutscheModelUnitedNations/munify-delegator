import { describe, expect, it } from 'vitest';
import { digestEntriesOf, type DigestMember } from './digestEntries';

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
	{ committeeId: 'ga', paperId: 'p1', handedInAt: at('2026-11-28T10:00:00Z') },
	{ committeeId: 'ga', paperId: 'p2', handedInAt: at('2026-11-30T10:00:00Z') },
	{ committeeId: 'sc', paperId: 'p3', handedInAt: at('2026-11-30T10:00:00Z') }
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
