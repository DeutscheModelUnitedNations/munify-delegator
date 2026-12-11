import { describe, expect, it } from 'vitest';
import {
	channelChange,
	FOLLOW_DEFAULTS,
	mayFollowAgendaItems,
	subscriptionChannels,
	webhookStatusOf,
	webhookUsable
} from './agendaItemSubscriptions';

const now = new Date('2026-12-04T12:00:00Z');

describe('mayFollowAgendaItems', () => {
	it('lets the roles reviewing papers follow agenda items', () => {
		expect(mayFollowAgendaItems('REVIEWER')).toBe(true);
		expect(mayFollowAgendaItems('PROJECT_MANAGEMENT')).toBe(true);
		expect(mayFollowAgendaItems('MEMBER')).toBe(false);
	});
});

describe('FOLLOW_DEFAULTS', () => {
	it('tells a new follow by mail and in the summary', () => {
		expect(FOLLOW_DEFAULTS).toEqual({ email: true, slack: false, digest: true });
	});
});

describe('webhookUsable', () => {
	const webhook = { disabledAt: null, retryAfter: null };

	it('calls a webhook switched on, in a conference allowing AI', () => {
		expect(webhookUsable({ webhook, aiAllowed: true, now })).toBe(true);
		expect(webhookUsable({ webhook, aiAllowed: false, now })).toBe(false);
		expect(webhookUsable({ webhook: undefined, aiAllowed: true, now })).toBe(false);
		expect(webhookUsable({ webhook: { ...webhook, disabledAt: now }, aiAllowed: true, now })).toBe(
			false
		);
	});

	it('waits as long as the target asked', () => {
		const later = new Date(now.getTime() + 60_000);
		expect(
			webhookUsable({ webhook: { ...webhook, retryAfter: later }, aiAllowed: true, now })
		).toBe(false);
		expect(webhookUsable({ webhook: { ...webhook, retryAfter: now }, aiAllowed: true, now })).toBe(
			true
		);
	});
});

describe('subscriptionChannels', () => {
	const base = {
		subscription: { email: true, slack: true, webhookId: 'hook' },
		role: 'REVIEWER',
		slackAvailable: true,
		webhook: { disabledAt: null, retryAfter: null },
		aiAllowed: true,
		now
	};

	it('lists the channels chosen that can tell now', () => {
		expect(subscriptionChannels(base)).toEqual(['EMAIL', 'SLACK', 'WEBHOOK']);
		expect(subscriptionChannels({ ...base, slackAvailable: false })).toEqual(['EMAIL', 'WEBHOOK']);
		expect(
			subscriptionChannels({
				...base,
				subscription: { email: false, slack: false, webhookId: null }
			})
		).toEqual([]);
	});

	it('tells nobody who may no longer review papers', () => {
		expect(subscriptionChannels({ ...base, role: 'MEMBER' })).toEqual([]);
	});
});

describe('webhookStatusOf', () => {
	const webhook = { disabledAt: null, disabledReason: null, retryAfter: null };

	it('tells on, waiting, switched off and refused apart', () => {
		expect(webhookStatusOf({ webhook, now })).toBe('ACTIVE');
		expect(
			webhookStatusOf({ webhook: { ...webhook, retryAfter: new Date(now.getTime() + 1000) }, now })
		).toBe('WAITING');
		expect(webhookStatusOf({ webhook: { ...webhook, retryAfter: now }, now })).toBe('ACTIVE');
		expect(webhookStatusOf({ webhook: { ...webhook, disabledAt: now }, now })).toBe('OFF');
		expect(
			webhookStatusOf({ webhook: { ...webhook, disabledAt: now, disabledReason: 'HTTP 401' }, now })
		).toBe('REFUSED');
	});
});

describe('channelChange', () => {
	it('sets the switched channel and leaves the others out', () => {
		expect(channelChange({ channel: 'slack', enabled: true })).toEqual({
			email: undefined,
			slack: true,
			digest: undefined
		});
		expect(channelChange({ channel: 'email', enabled: false }).email).toBe(false);
		expect(channelChange({ channel: 'digest', enabled: true }).digest).toBe(true);
	});
});
