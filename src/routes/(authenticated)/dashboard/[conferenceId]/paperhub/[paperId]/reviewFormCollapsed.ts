import type { PaperstatusEnum } from '#lib/api/rumbleClient/client';

/**
 * Whether the review form stays folded behind a "write a new review" button. An accepted paper
 * needs no further review as a rule, and an open form invites sending one by mistake (a late
 * "changes requested" after the acceptance). A draft of the reviewer's own means they already
 * chose to write one, so the form shows; so it does once they opened it.
 */
export function reviewFormCollapsed({
	currentStatus,
	hasOwnDraft,
	opened
}: {
	currentStatus: PaperstatusEnum;
	hasOwnDraft: boolean;
	opened: boolean;
}) {
	return currentStatus === 'ACCEPTED' && !hasOwnDraft && !opened;
}
