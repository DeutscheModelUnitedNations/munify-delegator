import { describe, expect, it } from 'vitest';
import { widgetReachIssues, type WidgetReachFacts } from './reach';

const open: WidgetReachFacts = {
	showCalendar: true,
	guidePublished: true,
	assignmentReleased: true,
	guidePageForPerson: true,
	inboxReachable: true
};

describe('widgetReachIssues', () => {
	it('has nothing to say while everything is open', () => {
		for (const widget of ['UPCOMING_EVENTS', 'GUIDE_PAGE', 'INBOX_REFERRAL', 'VENUE'] as const) {
			expect(widgetReachIssues({ widget, facts: open })).toEqual([]);
		}
	});

	it('warns about the schedule while participants cannot see it', () => {
		expect(
			widgetReachIssues({ widget: 'UPCOMING_EVENTS', facts: { ...open, showCalendar: false } })
		).toEqual(['CALENDAR_HIDDEN']);
	});

	it('warns about a guide not published or roles not released, then about a page not theirs', () => {
		expect(
			widgetReachIssues({ widget: 'GUIDE_PAGE', facts: { ...open, guidePublished: false } })
		).toEqual(['GUIDE_HIDDEN']);
		expect(
			widgetReachIssues({ widget: 'GUIDE_PAGE', facts: { ...open, assignmentReleased: false } })
		).toEqual(['GUIDE_HIDDEN']);
		expect(
			widgetReachIssues({ widget: 'GUIDE_PAGE', facts: { ...open, guidePageForPerson: false } })
		).toEqual(['GUIDE_PAGE_NOT_FOR_PERSON']);
	});

	it('warns about an inbox the participant cannot write to', () => {
		expect(
			widgetReachIssues({ widget: 'INBOX_REFERRAL', facts: { ...open, inboxReachable: false } })
		).toEqual(['INBOX_UNREACHABLE']);
		expect(
			widgetReachIssues({ widget: 'INBOX_REFERRAL', facts: { ...open, inboxReachable: null } })
		).toEqual([]);
	});

	it('ignores switches other widgets do not depend on', () => {
		expect(
			widgetReachIssues({
				widget: 'STATUS',
				facts: { ...open, showCalendar: false, guidePublished: false }
			})
		).toEqual([]);
	});
});
