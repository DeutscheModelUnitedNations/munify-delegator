import type * as schema from '#api/db/schema/index';
import { m } from '#lib/paraglide/messages';
import { translatePaperStatus, translatePaperType } from '#lib/utils/enumTranslations';
import type { SnapshotRole, SnapshotUser } from './dueEmails';
import { roleName } from './emailContent';
import { renderNoticeEmail, type ConferenceWording } from './emailDelivery';

/**
 * The mail telling a committee's chairs and consultants on the paper team that a paper was
 * submitted there: a first submission or a resubmission. When it goes out, and as one mail for
 * several papers, is `paperNotices.ts`'s; it is logged as sent by hand without a sender. Like
 * every team notification it tells what and where, never who: committee, agenda item, type,
 * version and the writing delegation's role, never the author or a word of the paper.
 */

const KIND = 'PAPER_SUBMITTED';

/** A submitted version of a paper, as its notifications describe it. */
export interface SubmittedPaper {
	paperId: string;
	versionId: string;
	conferenceId: string;
	conferenceTitle: string;
	committeeId: string;
	committeeAbbreviation: string;
	agendaItem: string;
	type: (typeof schema.paperType.enumValues)[number];
	/** SUBMITTED for a version handed in before any review, REVISED after one. */
	status: (typeof schema.paperStatus.enumValues)[number];
	version: number;
	/** The role of the delegation that wrote it. */
	role: SnapshotRole | null;
}

/** Where the paper opens. */
export const submittedPaperUrl = ({ origin, paper }: { origin: string; paper: SubmittedPaper }) =>
	`${origin}/dashboard/${paper.conferenceId}/paperhub/${paper.paperId}`;

/**
 * The placeholders of the mail and the Slack message, in the locale they are rendered in. What the
 * team wrote goes through `escape` (the Slack message escapes its control characters).
 */
export function paperSubmissionValues({
	paper,
	escape = (text) => text
}: {
	paper: SubmittedPaper;
	escape?: (text: string) => string;
}) {
	return {
		conference: escape(paper.conferenceTitle),
		committee: escape(paper.committeeAbbreviation),
		paper: escape(paper.agendaItem),
		paperType: translatePaperType(paper.type),
		delegation: escape((paper.role && roleName(paper.role)) || m.emailPaperSubmittedUnknownRole()),
		version: String(paper.version),
		status: translatePaperStatus(paper.status)
	};
}

/**
 * Renders the mail to `recipient` in their language and the conference's own words. `url` replaces
 * the paper's link (the notification test has no paper to open).
 */
export function renderPaperSubmittedEmail({
	recipient,
	paper,
	origin,
	wording,
	url = submittedPaperUrl({ origin, paper })
}: {
	recipient: SnapshotUser;
	paper: SubmittedPaper;
	origin: string;
	wording: ConferenceWording;
	url?: string;
}) {
	return renderNoticeEmail({
		kind: KIND,
		recipient,
		conferenceTitle: paper.conferenceTitle,
		wording,
		values: () => paperSubmissionValues({ paper }),
		button: () => ({
			label: m.emailAutoPaperSubmittedButton(),
			url
		})
	});
}
