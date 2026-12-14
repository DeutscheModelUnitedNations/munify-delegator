import type { ChatInbox } from '#lib/helpers/chat';
import type { ConferenceState } from '#lib/data/dashboardLinks';
import { m } from '#lib/paraglide/messages';

/**
 * The widgets the team sends into a team chat instead of text: a fixed catalog, one entry per
 * value of the `chat_widget` enum. A message names the widget and what it is about, never a copy
 * of anything: every reader builds the card live with their own rights (`ChatWidgetCard`). The
 * participant sees their own state; a team member only what they may read anyway, the rest of the
 * card stays without it. No widget gives anybody a new right, and none cuts short a guided page
 * (payment, documents): those show their state and lead to the start of the page.
 *
 * Shared by the API (`sendChatWidget` refuses what this refuses) and the picker.
 */

export const CHAT_WIDGETS = [
	'STATUS',
	'CERTIFICATE',
	'PAYMENT',
	'DOCUMENTS',
	'ROLE',
	'CHECK_IN',
	'UPCOMING_EVENTS',
	'VENUE',
	'GUIDE_PAGE',
	'PAPERHUB',
	'INBOX_REFERRAL'
] as const;
export type ChatWidget = (typeof CHAT_WIDGETS)[number];

/** What the conference decides about which widgets make sense right now. */
export interface WidgetConference {
	state: ConferenceState;
	assignmentReleased: boolean;
	unlockPayments: boolean;
	unlockDocuments: boolean;
}

/**
 * What a widget names besides itself, picked along in the picker: one entry or the next ones
 * (`calendarEntry`, optional), its page (`guidePage`, required), one paper of the participant or
 * the paperhub (`paper`, optional), the inbox it sends the participant to (`inbox`, required).
 */
const WIDGET_PARAMS = ['calendarEntry', 'guidePage', 'paper', 'inbox'] as const;
export type WidgetParam = (typeof WIDGET_PARAMS)[number];

export interface ChatWidgetSpec {
	widget: ChatWidget;
	/** Phosphor icon name, without `ph-` */
	icon: string;
	/** What the team picks, in the picker */
	title: () => string;
	/** The card's heading, to the participant */
	cardTitle: () => string;
	/** One sentence for the picker: what the participant gets */
	description: () => string;
	/**
	 * Shows the participant's own state, which the trusted persons must not learn (they do not
	 * know who writes): never offered in their inbox.
	 */
	personal: boolean;
	param?: WidgetParam;
	/** Whether it makes sense in the conference as it stands; the picker leaves it out otherwise. */
	availableIn: (conference: WidgetConference) => boolean;
	/** Words the picker's search matches besides the title and description */
	keywords: () => string;
}

const preparingOrActive = ({ state }: WidgetConference) =>
	state === 'PREPARATION' || state === 'ACTIVE';
const always = () => true;

export const CHAT_WIDGET_SPECS: Record<ChatWidget, ChatWidgetSpec> = {
	STATUS: {
		widget: 'STATUS',
		icon: 'clipboard-text',
		title: () => m.chatWidgetStatusTitle(),
		cardTitle: () => m.chatWidgetStatusCard(),
		description: () => m.chatWidgetStatusDescription(),
		keywords: () => m.chatWidgetStatusKeywords(),
		personal: true,
		availableIn: preparingOrActive
	},
	CERTIFICATE: {
		widget: 'CERTIFICATE',
		icon: 'certificate',
		title: () => m.chatWidgetCertificateTitle(),
		cardTitle: () => m.chatWidgetCertificateCard(),
		description: () => m.chatWidgetCertificateDescription(),
		keywords: () => m.chatWidgetCertificateKeywords(),
		personal: true,
		availableIn: ({ state }) => state === 'POST'
	},
	PAYMENT: {
		widget: 'PAYMENT',
		icon: 'hand-coins',
		title: () => m.chatWidgetPaymentTitle(),
		cardTitle: () => m.chatWidgetPaymentCard(),
		description: () => m.chatWidgetPaymentDescription(),
		keywords: () => m.chatWidgetPaymentKeywords(),
		personal: true,
		availableIn: ({ unlockPayments }) => unlockPayments
	},
	DOCUMENTS: {
		widget: 'DOCUMENTS',
		icon: 'signature',
		title: () => m.chatWidgetDocumentsTitle(),
		cardTitle: () => m.chatWidgetDocumentsCard(),
		description: () => m.chatWidgetDocumentsDescription(),
		keywords: () => m.chatWidgetDocumentsKeywords(),
		personal: true,
		availableIn: ({ unlockDocuments }) => unlockDocuments
	},
	ROLE: {
		widget: 'ROLE',
		icon: 'flag',
		title: () => m.chatWidgetRoleTitle(),
		cardTitle: () => m.chatWidgetRoleCard(),
		description: () => m.chatWidgetRoleDescription(),
		keywords: () => m.chatWidgetRoleKeywords(),
		personal: true,
		availableIn: ({ assignmentReleased }) => assignmentReleased
	},
	CHECK_IN: {
		widget: 'CHECK_IN',
		icon: 'qr-code',
		title: () => m.chatWidgetCheckInTitle(),
		cardTitle: () => m.chatWidgetCheckInCard(),
		description: () => m.chatWidgetCheckInDescription(),
		keywords: () => m.chatWidgetCheckInKeywords(),
		personal: false,
		availableIn: preparingOrActive
	},
	UPCOMING_EVENTS: {
		widget: 'UPCOMING_EVENTS',
		icon: 'calendar-dots',
		title: () => m.chatWidgetUpcomingTitle(),
		cardTitle: () => m.chatWidgetUpcomingCard(),
		description: () => m.chatWidgetUpcomingDescription(),
		keywords: () => m.chatWidgetUpcomingKeywords(),
		personal: false,
		param: 'calendarEntry',
		availableIn: ({ state }) => state !== 'POST'
	},
	VENUE: {
		widget: 'VENUE',
		icon: 'map-pin',
		title: () => m.chatWidgetVenueTitle(),
		cardTitle: () => m.chatWidgetVenueCard(),
		description: () => m.chatWidgetVenueDescription(),
		keywords: () => m.chatWidgetVenueKeywords(),
		personal: false,
		availableIn: always
	},
	GUIDE_PAGE: {
		widget: 'GUIDE_PAGE',
		icon: 'book-bookmark',
		title: () => m.chatWidgetGuideTitle(),
		cardTitle: () => m.chatWidgetGuideCard(),
		description: () => m.chatWidgetGuideDescription(),
		keywords: () => m.chatWidgetGuideKeywords(),
		personal: false,
		param: 'guidePage',
		availableIn: always
	},
	PAPERHUB: {
		widget: 'PAPERHUB',
		icon: 'files',
		title: () => m.chatWidgetPaperhubTitle(),
		cardTitle: () => m.chatWidgetPaperhubCard(),
		description: () => m.chatWidgetPaperhubDescription(),
		keywords: () => m.chatWidgetPaperhubKeywords(),
		personal: true,
		param: 'paper',
		availableIn: ({ assignmentReleased, state }) =>
			assignmentReleased && state !== 'PRE' && state !== 'PARTICIPANT_REGISTRATION'
	},
	INBOX_REFERRAL: {
		widget: 'INBOX_REFERRAL',
		icon: 'arrow-bend-up-right',
		title: () => m.chatWidgetReferralTitle(),
		cardTitle: () => m.chatWidgetReferralCard(),
		description: () => m.chatWidgetReferralDescription(),
		keywords: () => m.chatWidgetReferralKeywords(),
		personal: false,
		param: 'inbox',
		availableIn: always
	}
};

/** The inboxes a referral may send a participant to. */
const REFERRAL_INBOXES = [
	'PARTICIPANT_CARE',
	'CHAIR',
	'CONSULTANT',
	'ROLE_SUPPORT',
	'TRUSTED_PERSON'
] as const satisfies readonly ChatInbox[];

/** What a widget message names besides the widget. */
export interface WidgetParams {
	calendarEntryId?: string | null;
	guidePageId?: string | null;
	paperId?: string | null;
	inbox?: ChatInbox | null;
}

/** The arguments of `sendChatWidget` for `params`, leaving out what is not given. */
export function widgetParamArgs(params: WidgetParams) {
	return {
		calendarEntryId: params.calendarEntryId ?? undefined,
		guidePageId: params.guidePageId ?? undefined,
		paperId: params.paperId ?? undefined,
		inbox: params.inbox ?? undefined
	};
}

/** Why a widget cannot go into a chat right now; null when it can. */
export type WidgetRefusal = 'NOT_IN_INBOX' | 'NOT_AVAILABLE' | 'PARAMS';

/** Whether the widget may be sent from `inbox` (personal ones never to the trusted persons). */
function offeredIn({ widget, inbox }: { widget: ChatWidget; inbox: ChatInbox }) {
	return !(CHAT_WIDGET_SPECS[widget].personal && inbox === 'TRUSTED_PERSON');
}

/** The widgets the picker offers in an inbox, in the catalog's order. */
export function widgetsFor({
	inbox,
	conference
}: {
	inbox: ChatInbox;
	conference: WidgetConference;
}): ChatWidgetSpec[] {
	return CHAT_WIDGETS.filter(
		(widget) => offeredIn({ widget, inbox }) && CHAT_WIDGET_SPECS[widget].availableIn(conference)
	).map((widget) => CHAT_WIDGET_SPECS[widget]);
}

/** Whether exactly the params the widget takes are given (the required ones among them). */
export function paramsFit({ widget, params }: { widget: ChatWidget; params: WidgetParams }) {
	const param = CHAT_WIDGET_SPECS[widget].param;
	const given: Record<WidgetParam, boolean> = {
		calendarEntry: Boolean(params.calendarEntryId),
		guidePage: Boolean(params.guidePageId),
		paper: Boolean(params.paperId),
		inbox: Boolean(params.inbox)
	};
	const extra = WIDGET_PARAMS.some((key) => given[key] && key !== param);
	if (extra) return false;
	if (param === 'guidePage' && !given.guidePage) return false;
	if (param === 'inbox') {
		return REFERRAL_INBOXES.some((inbox) => inbox === params.inbox);
	}
	return true;
}

/** Why `widget` cannot be sent from `inbox` with `params` now; null when it can. */
export function widgetRefusal({
	widget,
	inbox,
	conference,
	params
}: {
	widget: ChatWidget;
	inbox: ChatInbox;
	conference: WidgetConference;
	params: WidgetParams;
}): WidgetRefusal | null {
	if (!offeredIn({ widget, inbox })) return 'NOT_IN_INBOX';
	if (!CHAT_WIDGET_SPECS[widget].availableIn(conference)) return 'NOT_AVAILABLE';
	if (!paramsFit({ widget, params })) return 'PARAMS';
	return null;
}

/** Whether the picker's search text matches a widget: every word somewhere in its texts. */
export function matchesSearch({ spec, search }: { spec: ChatWidgetSpec; search: string }) {
	const words = search.toLocaleLowerCase().split(/\s+/).filter(Boolean);
	if (words.length === 0) return true;
	const haystack = `${spec.title()} ${spec.description()} ${spec.keywords()}`.toLocaleLowerCase();
	return words.every((word) => haystack.includes(word));
}

/** The inboxes a referral sent from `from` may point to: every other one. */
export function referralTargets(from: ChatInbox): ChatInbox[] {
	return REFERRAL_INBOXES.filter((inbox) => inbox !== from);
}
