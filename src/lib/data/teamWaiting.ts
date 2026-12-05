import { m } from '#lib/paraglide/messages';
import { mayOpenTeamRoute, teamRoutes, type TeamRoute } from '#lib/data/teamRoutes';
import type { TeamAccess } from '#lib/helpers/teamAccess';
import { POSTAL_LOST_VIEW_ID } from '#lib/dataGrid/tables/presetViews';

/** The paper hub has a rule of its own on top of the team roles */
export type WaitingAccess = TeamAccess & { canSeePaperHub?: boolean };

/**
 * What waits for a team member in a conference, as the team's overview shows it: one tile per
 * thing to answer or decide, linking to the page where it is done. Pure, so the order and the
 * rule (nothing shown that is zero, nothing linked the caller may not open) are tested.
 */
export interface WaitingCounts {
	/** Unread messages in the team inboxes the caller answers */
	unreadMessages: number;
	/** Chats between participants reported and not settled (participant care) */
	reportedChats: number;
	/** Possible duplicate accounts nobody decided on */
	openDuplicates: number;
	/** Suggested school merges nobody merged or dismissed */
	schoolSuggestions: number;
	/** Mails the conference owes and does not send on its own */
	openEmails: number;
	/** Announcements not published yet */
	draftAnnouncements: number;
	/** Submitted or revised papers waiting for a review (only reviewers read them) */
	papersAwaitingReview: number;
	/** Agenda items whose reviewers asked for help */
	reviewHelpNeeded: number;
	/** Entrants on the waiting list not given a seat or hidden */
	waitingList: number;
	/** Mails that could not be sent */
	failedEmails: number;
	/** Postal documents said to be sent long enough ago that they should have come (participant care) */
	possiblyLostPost: number;
	/** Guardian sheets with a signature a scan could not tell (participant care) */
	unclearGuardianSheets: number;
	/** People whose application documents the team marked for review (participant care) */
	documentsInReview: number;
	/** Signed documents whose PDF could not be made (participant care) */
	failedDocumentPdfs: number;
}

export const NOTHING_WAITING: WaitingCounts = {
	unreadMessages: 0,
	reportedChats: 0,
	openDuplicates: 0,
	schoolSuggestions: 0,
	openEmails: 0,
	draftAnnouncements: 0,
	papersAwaitingReview: 0,
	reviewHelpNeeded: 0,
	waitingList: 0,
	failedEmails: 0,
	possiblyLostPost: 0,
	unclearGuardianSheets: 0,
	documentsInReview: 0,
	failedDocumentPdfs: 0
};

export interface WaitingItem {
	id: keyof WaitingCounts;
	count: number;
	/** The team page where it is done */
	route: TeamRoute;
	/** A query to add to the page's path, to open the right part of it */
	query?: string;
	/** What waits, as the tile's heading: several tiles can open the same page */
	title: string;
	label: string;
}

const ITEMS: {
	id: keyof WaitingCounts;
	routeId: string;
	query?: string;
	title: () => string;
	label: (count: number) => string;
}[] = [
	{
		id: 'reportedChats',
		title: () => m.teamWaitingTitleReportedChats(),
		routeId: 'messages',
		query: 'view=reports',
		label: (count) => m.chatReportsWaiting({ count })
	},
	{
		id: 'unreadMessages',
		title: () => m.teamWaitingTitleUnreadMessages(),
		routeId: 'messages',
		label: (count) => m.teamWaitingMessages({ count })
	},
	{
		id: 'openDuplicates',
		title: () => m.teamWaitingTitleOpenDuplicates(),
		routeId: 'plausibility',
		label: (count) => m.possibleDuplicatesUnreviewed({ count })
	},
	{
		id: 'schoolSuggestions',
		title: () => m.teamWaitingTitleSchoolSuggestions(),
		routeId: 'cleanup',
		label: (count) => m.schoolSuggestionsOpen({ count })
	},
	{
		id: 'possiblyLostPost',
		title: () => m.teamWaitingTitlePossiblyLostPost(),
		routeId: 'participants',
		query: `view=${POSTAL_LOST_VIEW_ID}`,
		label: (count) => m.teamWaitingPossiblyLostPost({ count })
	},
	{
		id: 'unclearGuardianSheets',
		title: () => m.teamWaitingTitleUnclearGuardianSheets(),
		routeId: 'participants',
		label: (count) => m.teamWaitingUnclearGuardianSheets({ count })
	},
	{
		id: 'documentsInReview',
		title: () => m.teamWaitingTitleDocumentsInReview(),
		routeId: 'participants',
		label: (count) => m.teamWaitingDocumentsInReview({ count })
	},
	{
		id: 'failedDocumentPdfs',
		title: () => m.teamWaitingTitleFailedDocumentPdfs(),
		routeId: 'participants',
		label: (count) => m.teamWaitingFailedDocumentPdfs({ count })
	},
	{
		id: 'waitingList',
		title: () => m.teamWaitingTitleWaitingList(),
		routeId: 'waitingList',
		label: (count) => m.teamWaitingWaitingList({ count })
	},
	{
		id: 'failedEmails',
		title: () => m.teamWaitingTitleFailedEmails(),
		routeId: 'emails',
		label: (count) => m.teamWaitingFailedEmails({ count })
	},
	{
		id: 'openEmails',
		title: () => m.teamWaitingTitleOpenEmails(),
		routeId: 'emails',
		label: (count) => m.teamWaitingEmails({ count })
	},
	{
		id: 'draftAnnouncements',
		title: () => m.teamWaitingTitleDraftAnnouncements(),
		routeId: 'announcement',
		label: (count) => m.teamWaitingDrafts({ count })
	},
	{
		id: 'papersAwaitingReview',
		title: () => m.teamWaitingTitlePapersAwaitingReview(),
		routeId: 'paperHub',
		label: (count) => m.teamWaitingPapers({ count })
	},
	{
		id: 'reviewHelpNeeded',
		title: () => m.teamWaitingTitleReviewHelpNeeded(),
		routeId: 'paperHub',
		label: (count) => m.teamWaitingReviewHelp({ count })
	}
];

export function waitingItems({
	counts,
	access
}: {
	counts: WaitingCounts;
	access: WaitingAccess;
}): WaitingItem[] {
	return ITEMS.flatMap((item) => {
		const count = counts[item.id];
		const route = teamRoutes.find((entry) => entry.id === item.routeId);
		if (count <= 0 || !route || !mayOpenTeamRoute({ route, access })) return [];
		return [
			{
				id: item.id,
				count,
				route,
				query: item.query,
				title: item.title(),
				label: item.label(count)
			}
		];
	});
}

/** Whether asking for a count makes sense: only for what the caller may open */
export function mayAskFor({ id, access }: { id: keyof WaitingCounts; access: WaitingAccess }) {
	const item = ITEMS.find((entry) => entry.id === id);
	const route = teamRoutes.find((entry) => entry.id === item?.routeId);
	return !!route && mayOpenTeamRoute({ route, access });
}
