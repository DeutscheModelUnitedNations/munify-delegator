import type { ChatWidget } from '#lib/chatWidgets/catalog';
import type { ChatInbox } from '#lib/helpers/chat';

/** What every widget card is read in. */
export interface WidgetContext {
	conferenceId: string;
	/** The participant of the team chat, whose state a personal card shows; null where unknown */
	participantId: string | null;
	/**
	 * Whether the reader is the participant themselves: their buttons work. The team sees the card
	 * as the participant does, as far as its own rights reach, with the buttons shown still.
	 */
	live: boolean;
}

/** The widget columns of a chat message, as the thread selects them (`fetchChatMessages`). */
export interface WidgetMessageFields {
	widget?: ChatWidget | null;
	widgetCalendarEntryId?: string | null;
	widgetGuidePageId?: string | null;
	widgetInbox?: ChatInbox | null;
}
