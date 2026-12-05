import { buildClientSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import { schema as introspection } from '#lib/api/rumbleClient/schema';
import type { WaitingAccess } from '#lib/data/teamWaiting';
import { checkedQuery } from './toolResults';
import { teamTodo, teamTodoCounts, teamTodoQuery } from './teamTodo';

const admin: WaitingAccess = { isAdmin: true, roles: [], canSeePaperHub: true };
const care: WaitingAccess = { isAdmin: false, roles: ['PARTICIPANT_CARE'], canSeePaperHub: true };
const reviewer: WaitingAccess = { isAdmin: false, roles: ['REVIEWER'], canSeePaperHub: true };
const member: WaitingAccess = { isAdmin: false, roles: ['MEMBER'], canSeePaperHub: false };

const answer = {
	openDuplicates: [{ id: 'd1' }, { id: 'd2' }],
	schoolSuggestions: [],
	lostPost: { postalShipments: { possiblyLost: 3 } },
	documentTodo: { unclearGuardianSheets: 2, documentsInReview: 0, failedDocumentPdfs: 0 },
	waitingList: 4,
	failedEmails: [{ id: 'f1' }],
	openEmails: [
		{ kind: 'PAYMENT_REMINDER', open: 5 },
		{ kind: 'APPLICATION_REMINDER', open: 7 }
	],
	automaticEmails: [{ kind: 'APPLICATION_REMINDER' }],
	draftAnnouncements: [{ id: 'a1' }],
	submittedPapers: 6,
	revisedPapers: 2,
	reviewHelpNeeded: [{ id: 'h1' }]
};

describe('teamTodoQuery', () => {
	it('asks a query the API accepts', () => {
		const query = teamTodoQuery(admin);
		if (!query) throw new Error('no query');
		expect(() =>
			checkedQuery({
				schema: buildClientSchema(introspection),
				query,
				variables: { conferenceId: 'c1' }
			})
		).not.toThrow();
	});

	it('asks only for what the caller may open', () => {
		const forReviewer = teamTodoQuery(reviewer) ?? '';
		expect(forReviewer).toContain('submittedPapers');
		expect(forReviewer).toContain('reviewHelpNeeded');
		expect(forReviewer).not.toContain('possibleDuplicates');
		expect(forReviewer).not.toContain('openEmailCounts');
		expect(teamTodoQuery(member)).toBeUndefined();
	});
});

describe('teamTodoCounts', () => {
	it('reads the counts the overview shows, leaving out mails sent on their own', () => {
		expect(teamTodoCounts({ data: answer, access: admin })).toEqual({
			unreadMessages: 0,
			reportedChats: 0,
			openDuplicates: 2,
			schoolSuggestions: 0,
			possiblyLostPost: 3,
			unclearGuardianSheets: 2,
			documentsInReview: 0,
			failedDocumentPdfs: 0,
			waitingList: 4,
			failedEmails: 1,
			openEmails: 5,
			draftAnnouncements: 1,
			papersAwaitingReview: 8,
			reviewHelpNeeded: 1
		});
	});

	it('reads nothing for what was not asked', () => {
		expect(teamTodoCounts({ data: undefined, access: member }).openDuplicates).toBe(0);
		expect(
			teamTodoCounts({
				data: { submittedPapers: 1, revisedPapers: 0, reviewHelpNeeded: [] },
				access: reviewer
			}).papersAwaitingReview
		).toBe(1);
	});
});

describe('teamTodo', () => {
	const pageUrl = (path: string) => `https://delegator.example.org/dashboard/c1/${path}`;

	it('lists what waits in the overview’s order, with the page where it is done', () => {
		const counts = teamTodoCounts({ data: answer, access: care });
		const { waiting } = teamTodo({ counts, access: care, pageUrl });
		expect(waiting.map((item) => item.id)).toEqual([
			'openDuplicates',
			'possiblyLostPost',
			'unclearGuardianSheets',
			'waitingList',
			'failedEmails',
			'openEmails',
			'draftAnnouncements',
			'papersAwaitingReview',
			'reviewHelpNeeded'
		]);
		expect(waiting[0]).toMatchObject({
			count: 2,
			page: 'plausibility',
			url: 'https://delegator.example.org/dashboard/c1/team/plausibility'
		});
		expect(waiting[1]?.url).toMatch(/team\/participants\?view=/);
		expect(waiting[0]?.label).not.toBe('');
	});

	it('says when nothing waits', () => {
		const counts = teamTodoCounts({ data: undefined, access: member });
		expect(teamTodo({ counts, access: member, pageUrl })).toEqual({
			waiting: [],
			note: 'Nothing waits on the pages you may open.'
		});
	});
});
