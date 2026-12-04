import { db } from '#api/db/db';
import { logger } from '#lib/logger';
import { tellPendingPapers } from '#api/handlers/notification/paperNotices';

/**
 * Tells whoever follows the agenda item that a version of a paper was submitted there, by mail, on
 * Slack and through their webhook, each as they chose and when their schedule says
 * (`paperNotices.ts`): right away for whoever has no delay, the others from the `send-emails`
 * job. Only papers on an agenda item reach anybody: an introduction paper tells nobody.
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
					agendaItem: { columns: { id: true } },
					delegation: { columns: { conferenceId: true } }
				}
			}
		}
	});
	const agendaItemId = version?.paper.agendaItem?.id;
	if (!version || !agendaItemId) return;
	await tellPendingPapers({
		conferenceId: version.paper.delegation.conferenceId,
		agendaItemId,
		origin
	});
}

/**
 * Tells the followers of a submitted version's agenda item, in the background after it was saved: the paper is
 * submitted whether or not anybody hears of it.
 */
export function announcePaperSubmission(args: Submission) {
	void announce(args).catch((error: unknown) =>
		logger.error('Telling about a submitted paper failed', error)
	);
}
