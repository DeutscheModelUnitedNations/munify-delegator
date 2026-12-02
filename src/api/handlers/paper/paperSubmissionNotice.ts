import { db } from '#api/db/db';
import { logger } from '#lib/logger';
import { tellPendingPapers } from '#api/handlers/notification/paperNotices';

/**
 * Tells a committee's chairs and consultants on the paper team that a version of a paper was
 * submitted there, by mail and on Slack, each as they chose and when their schedule says
 * (`paperNotices.ts`): right away for whoever has no delay, the others from the `send-emails`
 * job. Only papers on an agenda item reach a committee: an introduction paper tells nobody.
 */

interface Submission {
	versionId: string;
	origin: string;
}

async function announce({ versionId, origin }: Submission) {
	const version = await db.query.paperVersion.findFirst({
		where: { id: versionId },
		columns: { id: true },
		with: {
			paper: {
				columns: { id: true },
				with: {
					agendaItem: { columns: { committeeId: true } },
					delegation: { columns: { conferenceId: true } }
				}
			}
		}
	});
	const committeeId = version?.paper.agendaItem?.committeeId;
	if (!version || !committeeId) return;
	await tellPendingPapers({
		conferenceId: version.paper.delegation.conferenceId,
		committeeId,
		origin
	});
}

/**
 * Tells the committee of a submitted version, in the background after it was saved: the paper is
 * submitted whether or not anybody hears of it.
 */
export function announcePaperSubmission(args: Submission) {
	void announce(args).catch((error: unknown) =>
		logger.error('Telling the committee of a submitted paper failed', error)
	);
}
