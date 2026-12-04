import { describe, expect, test } from 'vitest';
import { m } from '#lib/paraglide/messages';
import { notificationTestToast, webhookTestToast } from './notificationTestToast';

describe('notificationTestToast', () => {
	test('says where to look once a test is sent', () => {
		expect(notificationTestToast({ channel: 'EMAIL', result: 'SENT' })).toEqual({
			success: true,
			message: m.notificationTestEmailSent()
		});
		expect(notificationTestToast({ channel: 'SLACK', result: 'SENT' })).toEqual({
			success: true,
			message: m.slackTestSent()
		});
	});

	test('says why a test did not go out', () => {
		expect(notificationTestToast({ channel: 'EMAIL', result: 'UNAVAILABLE' })).toEqual({
			success: false,
			message: m.notificationTestEmailFailed()
		});
		expect(notificationTestToast({ channel: 'EMAIL', result: undefined }).success).toBe(false);
		expect(notificationTestToast({ channel: 'SLACK', result: 'NOT_FOUND' }).message).toBe(
			m.slackNotFoundShort()
		);
		expect(notificationTestToast({ channel: 'SLACK', result: 'UNAVAILABLE' }).message).toBe(
			m.slackUnavailable()
		);
		expect(notificationTestToast({ channel: 'SLACK', result: undefined }).message).toBe(
			m.slackUnavailable()
		);
	});
});

describe('webhookTestToast', () => {
	test('tells taken, wait, refused and unreachable apart', () => {
		expect(webhookTestToast({ status: 200, outcome: 'SENT' }).success).toBe(true);
		expect(
			webhookTestToast({ status: 200, outcome: 'SENT', sessionUrl: 'https://claude.ai/code/s' })
				.sessionUrl
		).toBe('https://claude.ai/code/s');
		expect(webhookTestToast({ status: 429, outcome: 'WAIT' }).success).toBe(false);
		const refused = webhookTestToast({ status: 401, outcome: 'DISABLE', message: 'Invalid token' });
		expect(refused.success).toBe(false);
		expect(refused.message).toContain('401');
		expect(refused.message).toContain('Invalid token');
		expect(refused.message).toContain(m.webhookTestRefused({ status: '401' }));
		// an error of the target is no refusal
		expect(webhookTestToast({ status: 500, outcome: 'FAILED' }).message).toBe(
			m.webhookTestError({ status: '500' })
		);
		expect(webhookTestToast({ status: 0, outcome: 'FAILED' }).message).not.toContain('0');
		expect(webhookTestToast(undefined).success).toBe(false);
	});
});
