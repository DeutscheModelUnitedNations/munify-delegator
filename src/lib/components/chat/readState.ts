import { m } from '#lib/paraglide/messages';
import { isGroupChat, type ChatKind, type ChatSide, type ChatTeamStatus } from '#lib/helpers/chat';

/**
 * How the pages handle reading: who marks a chat read or unread where, what a team chat's status
 * reads as, and which chats a status filter keeps. Opening a chat reads it only for a participant
 * (`readsOnOpening`); the team says so on purpose.
 */

/** Whether the caller reads the chat as a team inbox, which reads it only by a status or an answer. */
export const readsAsInbox = ({ side, kind }: { side: ChatSide; kind: ChatKind }) =>
	side === 'TEAM' && kind === 'TEAM';

/**
 * Whether the chat list offers marking the chat read or unread right there: for the caller's own
 * chats and for every group they are in, the team's too. An inbox's chat gets its status in the
 * thread.
 */
export const marksReadInList = ({
	side,
	kind,
	open = false
}: {
	side: ChatSide;
	kind: ChatKind;
	/** The chat is open beside the list: its thread holds the read state, the list leaves it be. */
	open?: boolean;
}) => !open && (side === 'PARTICIPANT' || (side === 'TEAM' && isGroupChat(kind)));

/** The groups among the chats: a delegation's, a committee's or a custom role's. */
const isGroupLike = (kind: ChatKind) => kind === 'DELEGATION' || isGroupChat(kind);

/** How many messages of the caller's groups among the chats are unread (what "mark all read" clears). */
export function unreadInGroups(
	chats: readonly { kind: ChatKind; side: string; unreadCount: number }[]
) {
	return chats
		.filter((chat) => isGroupLike(chat.kind) && chat.side !== 'REVIEW')
		.reduce((sum, chat) => sum + chat.unreadCount, 0);
}

const TEAM_STATUS_LABEL: Record<ChatTeamStatus, () => string> = {
	SEEN: m.chatTeamStatusSeen,
	IN_PROGRESS: m.chatTeamStatusInProgress,
	DONE: m.chatTeamStatusDone,
	ANSWERED: m.chatTeamStatusAnswered
};

/** What a team chat's status reads as. */
export function teamStatusLabel(status: ChatTeamStatus) {
	return TEAM_STATUS_LABEL[status]();
}

/** The icon of a team chat's status. */
export const TEAM_STATUS_ICON: Record<ChatTeamStatus, string> = {
	SEEN: 'eye',
	IN_PROGRESS: 'hourglass-medium',
	DONE: 'check-circle',
	ANSWERED: 'arrow-bend-up-left'
};

/**
 * The status an inbox's chat list shows on a chat: what is not finished yet (`SEEN`,
 * `IN_PROGRESS`), which stays in view until somebody finishes it. Null for every other chat.
 */
export function listStatus(chat: {
	side: string;
	kind: ChatKind;
	teamStatus?: ChatTeamStatus | null;
}): 'SEEN' | 'IN_PROGRESS' | null {
	if (chat.side !== 'TEAM' || chat.kind !== 'TEAM') return null;
	return chat.teamStatus === 'SEEN' || chat.teamStatus === 'IN_PROGRESS' ? chat.teamStatus : null;
}

/** What the team's chat list is narrowed to by status. */
export type StatusFilter = 'ALL' | 'OPEN' | 'IN_PROGRESS';
export const STATUS_FILTERS: readonly StatusFilter[] = ['ALL', 'OPEN', 'IN_PROGRESS'];

/**
 * Whether a chat of the team's list is kept by the status filter. Open: something unread, or an
 * inbox's chat nobody finished (no status, seen, being worked on). In progress: an inbox's chat
 * somebody is working on.
 */
export function keptByStatus({
	chat,
	filter
}: {
	chat: { kind: ChatKind; unreadCount: number; teamStatus?: ChatTeamStatus | null };
	filter: StatusFilter;
}) {
	if (filter === 'ALL') return true;
	if (filter === 'IN_PROGRESS') return chat.teamStatus === 'IN_PROGRESS';
	if (chat.unreadCount > 0) return true;
	if (chat.kind !== 'TEAM') return false;
	return chat.teamStatus !== 'DONE' && chat.teamStatus !== 'ANSWERED';
}

/**
 * The message the unread line moves to once the whole chat is marked unread: the latest one not on
 * the reader's side (`standsOnOwn`). Undefined when there is none.
 */
export function latestFromOthers<T extends { id: string }>({
	messages,
	standsOnOwn
}: {
	messages: readonly T[];
	standsOnOwn: (message: T) => boolean;
}) {
	return messages.findLast((message) => !standsOnOwn(message))?.id;
}
