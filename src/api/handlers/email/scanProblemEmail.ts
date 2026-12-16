import { db } from '#api/db/db';
import { logger } from '#lib/logger';
import { m } from '#lib/paraglide/messages';
import { wantsNotification } from '#lib/helpers/teamNotifications';
import { preferencesOfMembers } from '#api/handlers/notification/notificationStore';
import { nanoid } from '#lib/helpers/nanoid';
import type { SnapshotUser } from './dueEmails';
import {
	loadWording,
	renderNoticeEmail,
	sendByHand,
	type ConferenceWording
} from './emailDelivery';
import { scanNoticeUrl, type ScanProblemNotice } from './scanNotice';

/**
 * Tells a team member that their scanner delivered pages nobody could be found for, or that could
 * not be read: those are kept for nobody, so the paper has to be scanned again. Pages that came to
 * nobody wait in their profile's queue for a while (`unassignedScan`), and the mail links there. It
 * goes out as the delivery is taken in, logged as sent by hand without a sender, unless they switched
 * it off (`SCAN_PROBLEM` in `#lib/helpers/teamNotifications`).
 */

const KIND = 'SCAN_PROBLEM';

/** Renders the mail to `recipient` in their language and the conference's own words. */
export function renderScanProblemEmail({
	recipient,
	notice,
	origin,
	wording
}: {
	recipient: SnapshotUser;
	notice: ScanProblemNotice;
	/** Without the app's address there is no link. */
	origin: string | undefined;
	wording: ConferenceWording;
}) {
	return renderNoticeEmail({
		kind: KIND,
		recipient,
		conferenceTitle: notice.conferenceTitle,
		wording,
		values: () => ({ scanner: notice.scanner }),
		items: notice.problems,
		button: origin
			? () => ({
					label: notice.queued ? m.scanProblemOpenQueue() : m.emailAutoScanProblemButton(),
					url: scanNoticeUrl({ notice, origin })
				})
			: undefined
	});
}

/** Sends the mail to the scanner's owner, if they want it. */
export async function sendScanProblemEmail({
	teamMemberId,
	notice,
	origin
}: {
	teamMemberId: string;
	notice: ScanProblemNotice;
	origin: string | undefined;
}): Promise<'sent' | 'unwanted' | 'failed'> {
	const member = await db.query.teamMember.findFirst({
		where: { id: teamMemberId },
		columns: { id: true },
		with: {
			user: {
				columns: {
					id: true,
					email: true,
					givenName: true,
					familyName: true,
					locale: true,
					birthday: true,
					messageNotificationEmails: true
				}
			}
		}
	});
	if (!member) return 'unwanted';
	const preferences = await preferencesOfMembers({
		teamMemberIds: [teamMemberId],
		channel: 'EMAIL'
	});
	const wanted = wantsNotification({
		preferences: preferences.get(teamMemberId) ?? [],
		key: { topic: KIND, teamFunctionId: null },
		channel: 'EMAIL',
		mailByDefault: member.user.messageNotificationEmails
	});
	if (!wanted) return 'unwanted';
	const wording = await loadWording(notice.conferenceId);
	const error = await sendByHand({
		conferenceId: notice.conferenceId,
		kind: KIND,
		userId: member.user.id,
		subjectKey: nanoid(),
		to: member.user.email,
		sentById: null,
		render: () => renderScanProblemEmail({ recipient: member.user, notice, origin, wording })
	});
	if (error === undefined) return 'sent';
	// an unreachable mail server gives no reason, which is a failure all the same
	logger.warn('Telling a scan problem by mail failed', { teamMemberId, error });
	return 'failed';
}
