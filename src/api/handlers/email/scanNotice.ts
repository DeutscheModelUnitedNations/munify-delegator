import { m } from '#lib/paraglide/messages';
import {
	describeScanProblem,
	isQueuedProblem,
	type ScanProblem
} from '#lib/paperScan/intake/problems';

/**
 * What the mail and the Slack message about a scanner's delivery say (`SCAN_PROBLEM`): a line per
 * problem, and a link to the pages that came to nobody, or to scanning the paper again.
 */

/** A delivery's problems as its notifications describe them. */
export interface ScanProblemNotice {
	conferenceId: string;
	conferenceTitle: string;
	/** What the owner calls the scanner. */
	scanner: string;
	/** A line per problem, in the locale it is asked in. */
	problems: () => string[];
	/** Whether pages of it went to the owner's queue of pages that came to nobody. */
	queued: boolean;
}

/** What a notice tells of a delivery's problems. */
export const noticeOf = ({
	problems,
	maxLines,
	...rest
}: Omit<ScanProblemNotice, 'problems' | 'queued'> & {
	problems: readonly ScanProblem[];
	/** More lines than this help nobody: the scanner's whole stack went wrong. */
	maxLines: number;
}): ScanProblemNotice => ({
	...rest,
	problems: () => {
		const lines = problems.map(describeScanProblem);
		return lines.length > maxLines ? [...lines.slice(0, maxLines), '…'] : lines;
	},
	queued: problems.some(isQueuedProblem)
});

/** The delivery a test about scan problems, or a preview of its mail, describes. */
export const sampleScanProblem = ({
	conferenceId,
	conferenceTitle
}: {
	conferenceId: string;
	conferenceTitle: string;
}): ScanProblemNotice =>
	noticeOf({
		conferenceId,
		conferenceTitle,
		scanner: m.scannerAccessNameSample(),
		problems: [
			{ file: 'scan.pdf', pages: [3, 4], reason: 'unreadable' },
			{ file: 'scan.pdf', pages: [7], reason: 'pageNoCode' }
		],
		maxLines: Infinity
	});

/** Where the paper is scanned again. */
const scanPageUrl = ({ origin, conferenceId }: { origin: string; conferenceId: string }) =>
	`${origin}/dashboard/${conferenceId}/team/postal-registration`;

/** Where the owner sees the pages that came to nobody. */
const scanQueueUrl = (origin: string) => `${origin}/my-account/scanners`;

/** Where a notice leads: to the pages that came to nobody where there are any, else to scan again. */
export const scanNoticeUrl = ({ notice, origin }: { notice: ScanProblemNotice; origin: string }) =>
	notice.queued ? scanQueueUrl(origin) : scanPageUrl({ origin, conferenceId: notice.conferenceId });
