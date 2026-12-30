import type { ChatInbox } from '#lib/helpers/chat';
import { fetchAllLive } from './allRows';
import { client } from './rumbleClient/client';

/**
 * The chats' shared queries. A chat list and the open thread both read a chat's summary, so the
 * selection lives here once; each component still fetches what it shows itself.
 */

const CONTACT = {
	participantId: true,
	roleKind: true,
	nationAlpha3Code: true,
	nationAlpha2Code: true,
	roleName: true,
	roleAbbreviation: true,
	roleIcon: true,
	committeeId: true,
	committeeAbbreviation: true,
	committeeName: true,
	ordinal: true,
	userId: true,
	suspended: true
} as const;

const CHAT_SUMMARY = {
	id: true,
	kind: true,
	inbox: true,
	side: true,
	committeeId: true,
	roleId: true,
	lastMessageAt: true,
	lastMessagePreview: true,
	unreadCount: true,
	underReview: true,
	archived: true,
	// the inbox's status, for whoever answers it; what the participant is told of it
	teamStatus: true,
	teamAcknowledgement: true,
	muted: true,
	trustedPersonName: true,
	committee: { abbreviation: true, name: true },
	role: { name: true, icon: true },
	contacts: CONTACT,
	people: { participantId: true, userId: true, name: true }
} as const;

const INBOX = {
	inbox: true,
	committeeId: true,
	committeeAbbreviation: true,
	committeeName: true,
	roleId: true,
	roleName: true,
	roleIcon: true,
	trustedPersonId: true,
	personName: true,
	chatId: true
} as const;

/** What narrows a chat list down: one inbox of the team, or everything the caller takes part in. */
export interface ChatListFilter {
	inbox?: ChatInbox;
	committeeId?: string | null;
	roleId?: string | null;
}

/** When a chat was last written in, as a number to sort by. */
const lastWritten = (chat: { lastMessageAt?: Date | string | null }) =>
	new Date(chat.lastMessageAt ?? 0).getTime();

/**
 * Every chat of the caller in a conference that holds a message, the latest first, however many
 * there are. Answers a reader to call in a `$derived` of its own. Only for a page that lists them;
 * how much waits in them is `fetchChatCounts`.
 */
export async function fetchChats({
	conferenceId,
	filter = {}
}: {
	conferenceId: string;
	filter?: ChatListFilter;
}) {
	const where = {
		conferenceId: { eq: conferenceId },
		lastMessageAt: { isNotNull: true },
		...(filter.inbox ? { kind: { eq: 'TEAM' as const }, inbox: { eq: filter.inbox } } : {}),
		...(filter.committeeId ? { committeeId: { eq: filter.committeeId } } : {}),
		...(filter.roleId ? { roleId: { eq: filter.roleId } } : {})
	};
	const read = await fetchAllLive({
		count: () => client.query.chatsCount({ __args: { where } }),
		page: (page) =>
			client.subscribe.chats({
				__args: { where, orderBy: { id: 'asc' }, ...page },
				...CHAT_SUMMARY
			})
	});
	return () => read().toSorted((a, b) => lastWritten(b) - lastWritten(a));
}

export type ChatSummary = ReturnType<Awaited<ReturnType<typeof fetchChats>>>[number];

/** What waits in the caller's chats of a conference, counted by the API over all of them. Live. */
export function fetchChatCounts(conferenceId: string) {
	return client.subscribe.chatCounts({
		__args: { conferenceId },
		unread: true,
		unreadInTeam: true,
		reported: true,
		latestUnreadChatIds: true
	});
}

/** The chats with these ids as a list shows them. */
export function fetchChatsById(ids: string[]) {
	return client.subscribe.chats({
		__args: { where: { id: { in: ids } }, orderBy: { lastMessageAt: 'desc' } },
		...CHAT_SUMMARY
	});
}

/**
 * One chat with what its thread needs on top of the summary, as a live list of one (or none, for a
 * chat the caller cannot read). Read the row through the list (`liveSnapshot`): a row taken out
 * once stays as it was when it was loaded.
 */
export function fetchChat(id: string) {
	return client.subscribe.chats({
		__args: { where: { id: { eq: id } } },
		...CHAT_SUMMARY,
		conferenceId: true,
		participantId: true,
		blockedByMe: true,
		writeRefusal: true,
		teamStatusAt: true,
		teamStatusByName: true
	});
}

export type OpenChat = Awaited<ReturnType<typeof fetchChat>>[number];

/** The latest `limit` messages of a chat, the newest first. */
export function fetchChatMessages({ chatId, limit }: { chatId: string; limit: number }) {
	return client.subscribe.chatMessages({
		__args: { where: { chatId: { eq: chatId } }, orderBy: { createdAt: 'desc' }, limit },
		id: true,
		body: true,
		createdAt: true,
		mine: true,
		fromTeam: true,
		authorName: true,
		authorParticipantId: true,
		paperId: true,
		// participant care's record of a message it hid; the parties read only that it was
		hiddenAt: true,
		hiddenByName: true,
		hiddenReason: true
	});
}

/** Everybody the caller can open a direct chat with. Not live: opened afresh with the picker. */
export function fetchChatContacts(conferenceId: string) {
	return client.query.chatContacts({ __args: { conferenceId }, ...CONTACT });
}

export type ChatContactRow = Awaited<ReturnType<typeof fetchChatContacts>>[number];

/**
 * The team inboxes a chat can be opened with: the caller's own as a participant, or, with
 * `participantId`, the ones the caller answers that reach that person.
 */
export function fetchChatInboxes({
	conferenceId,
	participantId
}: {
	conferenceId: string;
	participantId?: string;
}) {
	return client.subscribe.chatInboxes({ __args: { conferenceId, participantId }, ...INBOX });
}

export type ChatInboxRow = Awaited<ReturnType<typeof fetchChatInboxes>>[number];

/**
 * The groups of committees and custom roles of the conference the caller is in, opened or not:
 * as a participant the one of their seat, for the team those of their functions.
 */
export function fetchChatGroups(conferenceId: string) {
	return client.subscribe.chatGroups({
		__args: { conferenceId },
		kind: true,
		committeeId: true,
		committeeAbbreviation: true,
		committeeName: true,
		roleId: true,
		roleName: true,
		roleIcon: true,
		asTeam: true,
		chatId: true
	});
}

export type ChatGroupRow = Awaited<ReturnType<typeof fetchChatGroups>>[number];

/** The inboxes the caller answers that reach one person, asked once (on a click). */
export function fetchReachingInboxes({
	conferenceId,
	participantId
}: {
	conferenceId: string;
	participantId: string;
}) {
	return client.query.chatInboxes({ __args: { conferenceId, participantId }, ...INBOX });
}

/**
 * Whether the caller answers a team inbox of the conference: participant care, or a committee
 * function. Decides whether "write to delegate" is offered at all.
 */
export async function fetchAnswersInbox({
	conferenceId,
	userId,
	cares
}: {
	conferenceId: string;
	userId: string;
	cares: boolean;
}) {
	if (cares) return true;
	const functions = await client.subscribe.teamFunctions({
		__args: {
			where: { teamMember: { userId: { eq: userId }, conferenceId: { eq: conferenceId } } }
		},
		kind: true
	});
	return functions.length > 0;
}
