import { m } from '#lib/paraglide/messages';
import { STEP_ICONS } from '#lib/components/documents/documentSettings';
import { DOCUMENT_STEPS, type DocumentStepKind } from '#lib/documents/steps';
import { STEP_KEYS, type DocumentStep } from './documentSteps';

/** One line of the first step's overview: what a later step is about. */
export type StepOverview = { step: DocumentStep; title: string; hint: string; icon: string };

const KIND_OF = new Map<DocumentStep, DocumentStepKind>(
	DOCUMENT_STEPS.map((kind) => [STEP_KEYS[kind], kind])
);

const HINTS: Partial<Record<DocumentStep, () => string>> = {
	details: () => m.documentsOverviewDetails(),
	age: () => m.documentsOverviewAge(),
	guardians: () => m.documentsOverviewGuardians(),
	post: () => m.documentsOverviewPost(),
	done: () => m.documentsOverviewDone()
};

/** The steps after the first, each with its icon and a short hint. */
export function stepOverview(
	steps: readonly { step: DocumentStep; title: string }[]
): StepOverview[] {
	return (
		steps
			// a document is one line: its signing step is part of it
			// so is sending the sheet: its address and guide come with it
			.filter(
				({ step }) =>
					step !== 'info' && step !== 'address' && step !== 'guide' && !step.startsWith('sign:')
			)
			.map(({ step, title }) => {
				const kind = KIND_OF.get(step);
				return {
					step,
					title,
					hint: HINTS[step]?.() ?? m.documentsOverviewDocument(),
					icon: kind ? STEP_ICONS[kind] : 'signature'
				};
			})
	);
}
