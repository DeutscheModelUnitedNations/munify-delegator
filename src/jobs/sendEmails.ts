import { AsyncLocalStorage } from 'node:async_hooks';
import { sendDueEmails } from '#api/handlers/email/emailSweep';
import type { EmailCursor } from '#api/handlers/email/emailSnapshot';
import { conferencesSendingEmails } from '#api/handlers/email/emailSettings';
import { announceReleasedAnnouncements } from '#api/handlers/announcement/announcementRelease';
import { runTeamNotifications } from '#api/handlers/notification/teamNotificationSweep';
import { overwriteServerAsyncLocalStorage } from '#lib/paraglide/runtime';
import { sendEmailsConfig } from './config';
import { logger } from '#lib/logger';

/** Rounds per conference in one run at most, so a stuck sweep cannot keep the job alive. */
const MAX_ROUNDS = 50;

/**
 * Sends the mails that are due of the kinds switched to automatic, in every conference that has
 * any, through the same sweep as the team's "send now"; the team sends the others by hand from the
 * e-mail page. Every few minutes: the reminders are sent from here, and so is what the team is told
 * once it waited a member's delay (Slack messages, submitted papers) and their summaries
 * (`runTeamNotifications`). The links point at `APP_URL`.
 */
export async function runSendEmails() {
	const { APP_URL } = sendEmailsConfig();
	const origin = new URL(APP_URL).origin;
	// the app's requests get one from Paraglide's middleware; without it every mail would be in the
	// base locale, whatever `runWithLocale` asks for
	overwriteServerAsyncLocalStorage(new AsyncLocalStorage());
	// scheduled announcements whose time has come reach open pages from here
	const released = await announceReleasedAnnouncements();
	if (released > 0) logger.info('Released scheduled announcements', { released });
	// what waited a team member's delay, and the summaries that are due; failing, it keeps nobody
	// from the mails below
	try {
		const { digests } = await runTeamNotifications({ origin });
		if (digests > 0) logger.info('Sent team summaries', { digests });
	} catch (error) {
		logger.error('Telling the team failed', error);
	}
	for (const conferenceId of await conferencesSendingEmails()) {
		let from: EmailCursor | undefined;
		for (let round = 1; round <= MAX_ROUNDS; round++) {
			const { sent, failed, next } = await sendDueEmails({
				conferenceId,
				origin,
				...(from ? { from } : {})
			});
			logger.info('Sent due emails', { conferenceId, round, sent, failed, more: !!next });
			// nothing went out: whatever is left is another sweep's
			if (!next || sent + failed === 0) break;
			from = next;
		}
	}
}
