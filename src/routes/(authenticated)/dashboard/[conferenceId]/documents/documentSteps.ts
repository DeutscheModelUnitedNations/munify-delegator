import { shownSteps } from '#lib/components/flowSteps/shownSteps';
import { flowOrder, type DocumentStepKind, type OrderEntry } from '#lib/documents/steps';

/**
 * The steps of the application documents (`docs/plans/digital-documents.md`, "Participant flow"):
 * the fixed steps (what follows, the printed details, the age; for a minor whose documents ask
 * for guardians their sheet and sending it; everything signed) and one step per document the
 * person signs, in the order of the team's list (`flowOrder`).
 */
export type DocumentStep =
	'info' | 'details' | 'age' | `document:${string}` | 'guardians' | 'post' | 'done';

export const documentStep = (id: string): DocumentStep => `document:${id}`;

/** The flow's key of a fixed step. */
export const STEP_KEYS = {
	INFO: 'info',
	DETAILS: 'details',
	AGE: 'age',
	GUARDIAN_SHEET: 'guardians',
	GUARDIAN_POST: 'post',
	DONE: 'done'
} as const satisfies Record<DocumentStepKind, DocumentStep>;

export function documentSteps({
	read,
	details,
	confirmedDetails,
	ofAge,
	confirmedOfAge,
	documents,
	guardians,
	list = []
}: {
	read: boolean;
	/** The fingerprint of the details the documents print, undefined while some are missing. */
	details: string | undefined;
	confirmedDetails: string | undefined;
	/** Whether they are of age at the conference, undefined while their birthday is unknown. */
	ofAge: boolean | undefined;
	confirmedOfAge: boolean | undefined;
	/** The documents the person signs, in order, and whether each holds a valid signature. */
	documents: readonly { id: string; signed: boolean }[];
	/** For a minor whose documents ask for guardians: whether their sheet is issued and posted. */
	guardians?: { issued: boolean; posted: boolean };
	/** The team's list (steps and documents) in its order; without it the usual order. */
	list?: readonly OrderEntry[];
}) {
	const allSigned = documents.every((document) => document.signed);
	const signs = new Set(documents.map((document) => document.id));
	const listed = new Set(list.map((entry) => entry.id));
	const entries: OrderEntry[] = [
		...list.filter((entry) => entry.step !== null || signs.has(entry.id)),
		...documents
			.filter((document) => !listed.has(document.id))
			.map((document) => ({
				id: document.id,
				step: null,
				kind: 'SIGNED' as const,
				needsGuardianSignature: false
			}))
	];
	const steps: DocumentStep[] = flowOrder(entries).flatMap((item): DocumentStep[] => {
		if ('documentId' in item) return [documentStep(item.documentId)];
		if (item.step === 'AGE' && ofAge === undefined) return [];
		if ((item.step === 'GUARDIAN_SHEET' || item.step === 'GUARDIAN_POST') && !guardians) return [];
		return [STEP_KEYS[item.step]];
	});
	const done: Record<DocumentStep, boolean> = {
		info: read || allSigned,
		details: details !== undefined && confirmedDetails === details,
		age: confirmedOfAge === ofAge,
		guardians: guardians?.issued ?? true,
		post: guardians?.posted ?? true,
		done: false
	};
	for (const document of documents) done[documentStep(document.id)] = document.signed;
	return shownSteps({ steps, done, last: 'done' });
}
