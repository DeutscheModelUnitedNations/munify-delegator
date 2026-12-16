import type { PaperstatusEnum } from '#lib/api/rumbleClient/client';

/**
 * Whether the review form stays folded behind a button that opens it. An accepted paper needs no
 * further review as a rule, and an open form invites sending one by mistake (a late "changes
 * requested" after the acceptance). Right after a review went out from the page (`reviewedHere`),
 * the empty form below the success notice reads like it still waits for one, so it folds too.
 * A draft of the reviewer's own means they already chose to write one, so the form shows; so it
 * does once they opened it.
 */
export function reviewFormCollapsed({
	currentStatus,
	reviewedHere,
	hasOwnDraft,
	opened
}: {
	currentStatus: PaperstatusEnum;
	reviewedHere: boolean;
	hasOwnDraft: boolean;
	opened: boolean;
}) {
	return (currentStatus === 'ACCEPTED' || reviewedHere) && !hasOwnDraft && !opened;
}
