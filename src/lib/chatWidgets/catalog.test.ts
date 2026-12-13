import { describe, expect, it } from 'vitest';
import { chatWidget } from '#api/db/schema/messages';
import {
	CHAT_WIDGETS,
	CHAT_WIDGET_SPECS,
	matchesSearch,
	paramsFit,
	referralTargets,
	widgetParamArgs,
	widgetRefusal,
	widgetsFor,
	type WidgetConference
} from './catalog';

const preparing: WidgetConference = {
	state: 'PREPARATION',
	assignmentReleased: true,
	unlockPayments: true,
	unlockDocuments: true
};

describe('the widget catalog', () => {
	it('has one entry per value of the database enum', () => {
		expect([...CHAT_WIDGETS].sort()).toEqual([...chatWidget.enumValues].sort());
		for (const widget of CHAT_WIDGETS) expect(CHAT_WIDGET_SPECS[widget].widget).toBe(widget);
	});

	it('offers the trusted persons nothing personal', () => {
		const offered = widgetsFor({ inbox: 'TRUSTED_PERSON', conference: preparing });
		expect(offered.every((spec) => !spec.personal)).toBe(true);
		expect(offered.map((spec) => spec.widget)).toEqual([
			'CHECK_IN',
			'UPCOMING_EVENTS',
			'VENUE',
			'GUIDE_PAGE',
			'INBOX_REFERRAL'
		]);
	});

	it('follows the conference: the certificate only afterwards, payment once unlocked', () => {
		const during = widgetsFor({ inbox: 'PARTICIPANT_CARE', conference: preparing });
		expect(during.map((spec) => spec.widget)).not.toContain('CERTIFICATE');
		const after = widgetsFor({
			inbox: 'PARTICIPANT_CARE',
			conference: { ...preparing, state: 'POST' }
		}).map((spec) => spec.widget);
		expect(after).toContain('CERTIFICATE');
		expect(after).not.toContain('STATUS');
		const locked = widgetsFor({
			inbox: 'CHAIR',
			conference: { ...preparing, unlockPayments: false, unlockDocuments: false }
		}).map((spec) => spec.widget);
		expect(locked).not.toContain('PAYMENT');
		expect(locked).not.toContain('DOCUMENTS');
	});

	it('waits for the release with the role and the paperhub', () => {
		const unreleased = widgetsFor({
			inbox: 'PARTICIPANT_CARE',
			conference: { ...preparing, assignmentReleased: false }
		}).map((spec) => spec.widget);
		expect(unreleased).not.toContain('ROLE');
		expect(unreleased).not.toContain('PAPERHUB');
	});
});

describe('paramsFit', () => {
	it('takes only the param of the widget', () => {
		expect(paramsFit({ widget: 'STATUS', params: {} })).toBe(true);
		expect(paramsFit({ widget: 'STATUS', params: { paperId: 'p' } })).toBe(false);
		expect(paramsFit({ widget: 'UPCOMING_EVENTS', params: {} })).toBe(true);
		expect(paramsFit({ widget: 'UPCOMING_EVENTS', params: { calendarEntryId: 'e' } })).toBe(true);
		expect(paramsFit({ widget: 'UPCOMING_EVENTS', params: { guidePageId: 'g' } })).toBe(false);
		expect(paramsFit({ widget: 'PAPERHUB', params: { paperId: 'p' } })).toBe(true);
	});

	it('needs the page of a guide widget and the inbox of a referral', () => {
		expect(paramsFit({ widget: 'GUIDE_PAGE', params: {} })).toBe(false);
		expect(paramsFit({ widget: 'GUIDE_PAGE', params: { guidePageId: 'g' } })).toBe(true);
		expect(paramsFit({ widget: 'INBOX_REFERRAL', params: {} })).toBe(false);
		expect(paramsFit({ widget: 'INBOX_REFERRAL', params: { inbox: 'CHAIR' } })).toBe(true);
	});
});

describe('widgetRefusal', () => {
	it('names why a widget cannot go out', () => {
		expect(
			widgetRefusal({
				widget: 'STATUS',
				inbox: 'TRUSTED_PERSON',
				conference: preparing,
				params: {}
			})
		).toBe('NOT_IN_INBOX');
		expect(
			widgetRefusal({ widget: 'CERTIFICATE', inbox: 'CHAIR', conference: preparing, params: {} })
		).toBe('NOT_AVAILABLE');
		expect(
			widgetRefusal({ widget: 'GUIDE_PAGE', inbox: 'CHAIR', conference: preparing, params: {} })
		).toBe('PARAMS');
		expect(
			widgetRefusal({ widget: 'STATUS', inbox: 'CHAIR', conference: preparing, params: {} })
		).toBeNull();
	});
});

describe('matchesSearch', () => {
	it('matches every word somewhere in the texts', () => {
		const spec = CHAT_WIDGET_SPECS.CERTIFICATE;
		expect(matchesSearch({ spec, search: '' })).toBe(true);
		expect(matchesSearch({ spec, search: 'Zertifikat' })).toBe(true);
		expect(matchesSearch({ spec, search: 'zert download' })).toBe(true);
		expect(matchesSearch({ spec, search: 'kalender' })).toBe(false);
	});
});

describe('referralTargets', () => {
	it('points to every other inbox', () => {
		expect(referralTargets('CHAIR')).toEqual([
			'PARTICIPANT_CARE',
			'CONSULTANT',
			'ROLE_SUPPORT',
			'TRUSTED_PERSON'
		]);
	});
});

describe('widgetParamArgs', () => {
	it('leaves out what is not given and keeps what is', () => {
		expect(widgetParamArgs({})).toEqual({
			calendarEntryId: undefined,
			guidePageId: undefined,
			paperId: undefined,
			inbox: undefined
		});
		expect(
			widgetParamArgs({
				calendarEntryId: null,
				guidePageId: 'page',
				paperId: 'paper',
				inbox: 'CHAIR'
			})
		).toEqual({
			calendarEntryId: undefined,
			guidePageId: 'page',
			paperId: 'paper',
			inbox: 'CHAIR'
		});
	});
});
