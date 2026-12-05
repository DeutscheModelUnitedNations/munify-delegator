import { m } from '#lib/paraglide/messages';
import type { StepOrderIssue } from './steps';

/** Why an order of the document list cannot be kept, for the team (list and API alike). */
export const stepOrderIssueText: Record<StepOrderIssue, () => string> = {
	detailsAfterDocument: () => m.documentStepOrderDetails(),
	ageAfterDocument: () => m.documentStepOrderAge(),
	sheetBeforeGuardianDocument: () => m.documentStepOrderSheet(),
	postBeforeSheet: () => m.documentStepOrderPost(),
	doneNotLast: () => m.documentStepOrderDone()
};
