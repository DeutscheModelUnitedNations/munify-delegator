import { m } from '#lib/paraglide/messages';
import type { NotificationChannel } from '#lib/helpers/teamNotifications';

/**
 * What the page says after a test notification: `result` is `sendNotificationTest`'s answer, or
 * undefined when the request failed.
 */
export function notificationTestToast({
	channel,
	result
}: {
	channel: NotificationChannel;
	result: string | undefined;
}): { success: boolean; message: string } {
	if (result === 'SENT') {
		return {
			success: true,
			message: channel === 'EMAIL' ? m.notificationTestEmailSent() : m.slackTestSent()
		};
	}
	if (channel === 'EMAIL') return { success: false, message: m.notificationTestEmailFailed() };
	return {
		success: false,
		message: result === 'NOT_FOUND' ? m.slackNotFoundShort() : m.slackUnavailable()
	};
}

/**
 * What the page says after testing a webhook: `result` is `testNotificationWebhook`'s answer, or
 * undefined when the request failed. A routine's session is linked from the toast.
 */
/** Why a test did not arrive: nobody answered, the target refused it, or it answered with an error. */
function failureOf({ status, outcome }: { status: number; outcome: string }) {
	if (status === 0) return m.webhookTestUnreachable();
	return outcome === 'DISABLE'
		? m.webhookTestRefused({ status: String(status) })
		: m.webhookTestError({ status: String(status) });
}

export function webhookTestToast(
	result:
		| { status: number; outcome: string; message?: string | null; sessionUrl?: string | null }
		| undefined
): { success: boolean; message: string; sessionUrl?: string } {
	if (!result) return { success: false, message: m.webhookTestFailed() };
	if (result.outcome === 'SENT') {
		return {
			success: true,
			message: m.webhookTestSent(),
			sessionUrl: result.sessionUrl ?? undefined
		};
	}
	if (result.outcome === 'WAIT') return { success: false, message: m.webhookTestWait() };
	const detail = result.message ? `: ${result.message}` : '';
	return {
		success: false,
		message: failureOf(result) + detail
	};
}
