import { m } from '#lib/paraglide/messages';
import type { StepOrderIssue } from './steps';

/** Why an order of the document list cannot be kept, for the team (list and API alike). */
export const stepOrderIssueText: Record<StepOrderIssue, () => string> = {
	lockedNotFirst: () => m.documentStepOrderLocked(),
	sheetBeforeGuardianDocument: () => m.documentStepOrderSheet(),
	lockedNotLast: () => m.documentStepOrderLockedEnd()
};
