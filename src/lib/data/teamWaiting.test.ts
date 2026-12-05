import { describe, expect, test } from 'vitest';
import type { TeamAccess } from '#lib/helpers/teamAccess';
import {
	mayAskFor,
	NOTHING_WAITING,
	waitingItems,
	type WaitingAccess,
	type WaitingCounts
} from './teamWaiting';

const as = (...roles: TeamAccess['roles']): TeamAccess => ({ isAdmin: false, roles });
const everything: WaitingCounts = {
	unreadMessages: 3,
	reportedChats: 1,
	openDuplicates: 2,
	schoolSuggestions: 4,
	openEmails: 5,
	draftAnnouncements: 6,
	papersAwaitingReview: 7,
	reviewHelpNeeded: 8,
	waitingList: 9,
	failedEmails: 10,
	possiblyLostPost: 11,
	unclearGuardianSheets: 12,
	documentsInReview: 13,
	failedDocumentPdfs: 14
};
const ids = ({ counts, access }: { counts: WaitingCounts; access: WaitingAccess }) =>
	waitingItems({ counts, access }).map((item) => item.id);

describe('waitingItems', () => {
	test('lists nothing while nothing waits', () => {
		expect(waitingItems({ counts: NOTHING_WAITING, access: { isAdmin: true, roles: [] } })).toEqual(
			[]
		);
	});

	test('gives every tile its own title, also where several open one page', () => {
		const titles = waitingItems({
			counts: everything,
			access: { isAdmin: true, roles: [] }
		}).map((item) => item.title);
		expect(new Set(titles).size).toBe(titles.length);
	});

	test('lists everything for an admin, reports first', () => {
		expect(ids({ counts: everything, access: { isAdmin: true, roles: [] } })).toEqual([
			'reportedChats',
			'unreadMessages',
			'openDuplicates',
			'schoolSuggestions',
			'possiblyLostPost',
			'unclearGuardianSheets',
			'documentsInReview',
			'failedDocumentPdfs',
			'waitingList',
			'failedEmails',
			'openEmails',
			'draftAnnouncements',
			'papersAwaitingReview',
			'reviewHelpNeeded'
		]);
	});

	test('leaves out what is zero', () => {
		const counts = { ...NOTHING_WAITING, openDuplicates: 1 };
		expect(ids({ counts, access: as('PARTICIPANT_CARE') })).toEqual(['openDuplicates']);
	});

	test('never links a page the caller may not open', () => {
		// a reviewer answers inboxes, but neither cares for participants nor writes announcements
		expect(ids({ counts: everything, access: as('REVIEWER') })).toEqual([
			'reportedChats',
			'unreadMessages'
		]);
		// the content lead writes announcements but sees none of the care pages
		expect(ids({ counts: everything, access: as('CONTENT_LEAD') })).toEqual([
			'reportedChats',
			'unreadMessages',
			'draftAnnouncements'
		]);
	});

	test('opens the reports of the messages page, and the inboxes for the unread', () => {
		const [reports, unread] = waitingItems({ counts: everything, access: as('PARTICIPANT_CARE') });
		expect(reports).toMatchObject({ route: { path: 'team/messages' }, query: 'view=reports' });
		expect(unread).toMatchObject({ route: { path: 'team/messages' } });
		expect(unread?.query).toBeUndefined();
	});

	test('carries the count', () => {
		const [item] = waitingItems({
			counts: { ...NOTHING_WAITING, openEmails: 7 },
			access: as('PROJECT_MANAGEMENT')
		});
		expect(item?.count).toBe(7);
	});
});

test('lists the papers only for whoever may open the paper hub', () => {
	const counts = { ...NOTHING_WAITING, papersAwaitingReview: 2 };
	expect(ids({ counts, access: as('REVIEWER') })).toEqual([]);
	expect(ids({ counts, access: { ...as('REVIEWER'), canSeePaperHub: true } })).toEqual([
		'papersAwaitingReview'
	]);
	const [item] = waitingItems({ counts, access: { ...as('REVIEWER'), canSeePaperHub: true } });
	expect(item?.route.path).toBe('paperhub');
});

describe('mayAskFor', () => {
	test('asks only for what the caller may open', () => {
		expect(mayAskFor({ id: 'openDuplicates', access: as('PARTICIPANT_CARE') })).toBe(true);
		expect(mayAskFor({ id: 'openDuplicates', access: as('REVIEWER') })).toBe(false);
		expect(mayAskFor({ id: 'draftAnnouncements', access: as('CONTENT_LEAD') })).toBe(true);
		expect(mayAskFor({ id: 'draftAnnouncements', access: as('MEMBER') })).toBe(false);
		expect(mayAskFor({ id: 'papersAwaitingReview', access: as('REVIEWER') })).toBe(false);
		expect(
			mayAskFor({ id: 'papersAwaitingReview', access: { ...as('REVIEWER'), canSeePaperHub: true } })
		).toBe(true);
	});
});

test('asks reviewers for help only where they may open the paper hub', () => {
	const counts = { ...NOTHING_WAITING, reviewHelpNeeded: 1 };
	expect(ids({ counts, access: as('REVIEWER') })).toEqual([]);
	expect(ids({ counts, access: { ...as('REVIEWER'), canSeePaperHub: true } })).toEqual([
		'reviewHelpNeeded'
	]);
});

test('shows the waiting list and failed mails to participant care only', () => {
	const counts = { ...NOTHING_WAITING, waitingList: 1, failedEmails: 1 };
	expect(ids({ counts, access: as('PARTICIPANT_CARE') })).toEqual(['waitingList', 'failedEmails']);
	expect(ids({ counts, access: as('CONTENT_LEAD') })).toEqual([]);
});

test('leads participant care to the post possibly lost, in its table view', () => {
	const counts = { ...NOTHING_WAITING, possiblyLostPost: 2 };
	const [item] = waitingItems({ counts, access: as('PARTICIPANT_CARE') });
	expect(item).toMatchObject({
		id: 'possiblyLostPost',
		count: 2,
		query: 'view=preset-participants-postal-lost'
	});
	expect(ids({ counts, access: as('REVIEWER') })).toEqual([]);
});
