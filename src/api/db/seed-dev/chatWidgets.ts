import type * as schema from '../schema';
import type { DevAccountSub } from '../seed-data/devAccounts';
import type { ChatWidget } from '#lib/chatWidgets/catalog';
import { chatMessageId } from './messages';
import type { ConferenceSeed } from './context';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

type Inbox = NonNullable<(typeof schema.chat.$inferInsert)['inbox']>;

interface SeedWidget {
	kind: ChatWidget;
	calendarEntryId?: string;
	guidePageId?: string;
	paperId?: string;
	inbox?: Inbox;
}

/**
 * Every widget once (and the variants with a parameter) in chats the messages seed already made
 * (`addMessages`), sent days before their last message so the chats stay as they were:
 * - participant care → `dev-delegate`: the whole catalog, as the person sees it live and
 *   participant care with its own rights;
 * - the chairs of the first committee → `dev-head-delegate`: personal cards the chairs send blind
 *   (greyed for them);
 * - the trusted persons → `dev-delegate-minor`: only the general cards they may send.
 * Runs after the calendar, the papers and the guide, whose rows the cards name.
 */
export function addChatWidgets(cs: ConferenceSeed) {
	const participantRowId = (userId: string) => cs.rowId(`participant-${userId}`);
	const dayIds = new Set(
		cs.batch.calendarDay.filter((day) => day.conferenceId === cs.id).map((day) => day.id)
	);
	const entry = cs.batch.calendarEntry
		.filter((row) => dayIds.has(row.calendarDayId))
		.toSorted((a, b) => a.startTime.getTime() - b.startTime.getTime())
		.find((row) => row.name !== 'Mittagspause');
	const organisationPage = cs.rowId('guide-organisation');
	const guidePageId = cs.batch.guidePage.some((page) => page.id === organisationPage)
		? organisationPage
		: undefined;
	const paperOf = (userId: string) =>
		cs.batch.paper.find((paper) => paper.authorParticipantId === participantRowId(userId))?.id;

	const send = ({
		chat,
		by,
		widgets
	}: {
		chat: string;
		by: DevAccountSub;
		widgets: (SeedWidget | false | '' | undefined)[];
	}) => {
		const chatId = cs.rowId(`chat-${chat}`);
		if (!cs.batch.chat.some((row) => row.id === chatId)) return;
		const sent = widgets.filter((widget): widget is SeedWidget => !!widget);
		const start = Date.now() - 3 * DAY;
		for (const [index, widget] of sent.entries()) {
			cs.batch.chatMessage.push({
				id: chatMessageId({ chatId, index: 100 + index }),
				chatId,
				createdAt: new Date(start + index * MINUTE),
				body: '',
				fromTeam: true,
				teamAuthorUserId: by,
				widget: widget.kind,
				widgetCalendarEntryId: widget.calendarEntryId ?? null,
				widgetGuidePageId: widget.guidePageId ?? null,
				paperId: widget.paperId ?? null,
				widgetInbox: widget.inbox ?? null
			});
		}
	};

	const delegatePaper = paperOf('dev-delegate');
	send({
		chat: 'care-waiting',
		by: 'dev-team-care',
		widgets: [
			{ kind: 'STATUS' },
			{ kind: 'PAYMENT' },
			{ kind: 'DOCUMENTS' },
			{ kind: 'ROLE' },
			{ kind: 'CHECK_IN' },
			{ kind: 'UPCOMING_EVENTS' },
			entry?.id && { kind: 'UPCOMING_EVENTS', calendarEntryId: entry.id },
			{ kind: 'VENUE' },
			guidePageId && { kind: 'GUIDE_PAGE', guidePageId },
			{ kind: 'PAPERHUB' },
			delegatePaper && { kind: 'PAPERHUB', paperId: delegatePaper },
			{ kind: 'CERTIFICATE' },
			{ kind: 'INBOX_REFERRAL', inbox: 'CHAIR' },
			{ kind: 'INBOX_REFERRAL', inbox: 'TRUSTED_PERSON' }
		]
	});
	send({
		chat: 'chairs',
		by: 'dev-team-member',
		widgets: [
			{ kind: 'STATUS' },
			{ kind: 'ROLE' },
			{ kind: 'PAPERHUB' },
			{ kind: 'UPCOMING_EVENTS' },
			{ kind: 'INBOX_REFERRAL', inbox: 'PARTICIPANT_CARE' }
		]
	});
	send({
		chat: 'trusted-shared',
		by: 'dev-team-member',
		widgets: [
			{ kind: 'VENUE' },
			{ kind: 'CHECK_IN' },
			guidePageId && { kind: 'GUIDE_PAGE', guidePageId },
			{ kind: 'INBOX_REFERRAL', inbox: 'PARTICIPANT_CARE' }
		]
	});
}
