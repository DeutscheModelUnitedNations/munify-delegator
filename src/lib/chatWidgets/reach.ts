import type { ChatWidget } from './catalog';

/**
 * Why the participant will not see what a widget is about, although it can be sent: a switch of
 * the conference that is still off, or what the widget names not being theirs. Each is a warning
 * in the picker, never a refusal.
 */
export const WIDGET_REACH_ISSUES = [
	'CALENDAR_HIDDEN',
	'GUIDE_HIDDEN',
	'GUIDE_PAGE_NOT_FOR_PERSON',
	'INBOX_UNREACHABLE'
] as const;
export type WidgetReachIssue = (typeof WIDGET_REACH_ISSUES)[number];

/** What the issues are decided on; a check that does not apply to the widget stays null. */
export interface WidgetReachFacts {
	showCalendar: boolean;
	guidePublished: boolean;
	assignmentReleased: boolean;
	/** The picked guide page is in the participant's own guide */
	guidePageForPerson: boolean | null;
	/** The participant can write to the inbox a referral points to */
	inboxReachable: boolean | null;
}

/** The issues of `widget` for the participant, from the facts loaded for it. */
export function widgetReachIssues({
	widget,
	facts
}: {
	widget: ChatWidget;
	facts: WidgetReachFacts;
}): WidgetReachIssue[] {
	if (widget === 'UPCOMING_EVENTS') return facts.showCalendar ? [] : ['CALENDAR_HIDDEN'];
	if (widget === 'GUIDE_PAGE') {
		if (!facts.guidePublished || !facts.assignmentReleased) return ['GUIDE_HIDDEN'];
		return facts.guidePageForPerson === false ? ['GUIDE_PAGE_NOT_FOR_PERSON'] : [];
	}
	if (widget === 'INBOX_REFERRAL')
		return facts.inboxReachable === false ? ['INBOX_UNREACHABLE'] : [];
	return [];
}
