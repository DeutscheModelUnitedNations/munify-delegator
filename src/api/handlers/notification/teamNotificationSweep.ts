import { db } from '#api/db/db';
import { logger } from '#lib/logger';
import { tellWaitingOnSlack } from './slackNotifications';
import { tellPendingPapers } from './paperNotices';
import { tellReviewedPaperChanges } from './reviewedPaperNotices';
import { sendDueDigests } from './teamDigest';

/**
 * What the `send-emails` job tells the team besides the mails: messages, submitted papers and
 * changes on reviewed papers (`reviewedPaperNotices.ts`) that
 * waited a member's delay (`notificationSchedule`), on Slack and (papers) by mail, in every
 * conference that is not over, and the summaries that are due. A conference that fails is logged
 * and does not keep the others from being told.
 */
export async function runTeamNotifications({
	origin,
	now = new Date()
}: {
	origin: string;
	now?: Date;
}) {
	const conferences = await db.query.conference.findMany({
		where: { state: { ne: 'POST' } },
		columns: { id: true }
	});
	for (const { id: conferenceId } of conferences) {
		try {
			await tellWaitingOnSlack({ conferenceId, origin, now });
		} catch (error) {
			logger.error('Telling waiting messages on Slack failed', { conferenceId, error });
		}
		try {
			await tellPendingPapers({ conferenceId, origin, now });
		} catch (error) {
			logger.error('Telling submitted papers failed', { conferenceId, error });
		}
		try {
			await tellReviewedPaperChanges({ conferenceId, origin, now });
		} catch (error) {
			logger.error('Telling changes on reviewed papers failed', { conferenceId, error });
		}
	}
	const digests = await sendDueDigests({ origin, now });
	return { digests };
}
