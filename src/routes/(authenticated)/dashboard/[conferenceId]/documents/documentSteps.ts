import { shownSteps } from '#lib/components/flowSteps/shownSteps';
import { flowOrder, type DocumentStepKind, type OrderEntry } from '#lib/documents/steps';

/**
 * The steps of the application documents (`docs/plans/digital-documents.md`, "Participant flow"):
 * the fixed steps (what follows, the printed details, the age; for a minor whose documents ask
 * for guardians their sheet and sending it; everything signed) and one step per document the
 * person signs, in the order of the team's list (`flowOrder`).
 */
export type DocumentStep =
	| 'info'
	| 'details'
	| 'age'
	| `document:${string}`
	| `sign:${string}`
	| 'guardians'
	| 'address'
	| 'guide'
	| 'post'
	| 'done';

/** The steps of the guardians' document: their names, where it goes, the guide, sending it. */
export type GuardianStep = Extract<DocumentStep, 'guardians' | 'address' | 'guide' | 'post'>;
const GUARDIAN_STEPS: readonly DocumentStep[] = ['guardians', 'address', 'guide', 'post'];
export const isGuardianStep = (step: DocumentStep): step is GuardianStep =>
	GUARDIAN_STEPS.includes(step);

/** A document's step: read it and fill it in; once signed, the one step left of it. */
export const documentStep = (id: string): DocumentStep => `document:${id}`;
/** The step after it while unsigned: the answers at a glance and the signature. */
export const signStep = (id: string): DocumentStep => `sign:${id}`;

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
	rereading = false,
	details,
	confirmedDetails,
	ofAge,
	confirmedOfAge,
	documents,
	guardians,
	postSteps = true,
	list = []
}: {
	read: boolean;
	/** The person opened the info again to look at it: open even once everything is signed. */
	rereading?: boolean;
	/** The fingerprint of the details the documents print, undefined while some are missing. */
	details: string | undefined;
	confirmedDetails: string | undefined;
	/** Whether they are of age at the conference, undefined while their birthday is unknown. */
	ofAge: boolean | undefined;
	confirmedOfAge: boolean | undefined;
	/**
	 * The documents the person signs, in order: whether each holds a valid signature, and whether
	 * its text is filled in here (its signing step opens).
	 */
	documents: readonly { id: string; signed: boolean; filled?: boolean }[];
	/**
	 * For a minor whose documents ask for guardians: whether their sheet is issued and posted, and
	 * of sending it whether they went on from the address and passed the guide.
	 */
	guardians?: { issued: boolean; posted: boolean; addressSeen?: boolean; guideSeen?: boolean };
	/**
	 * Whether the steps sending the guardian sheet are shown: not on a device in kiosk mode, where
	 * the team prints the sheet and the person posts it from their own account later.
	 */
	postSteps?: boolean;
	/** The team's list (steps and documents) in its order; without it the usual order. */
	list?: readonly OrderEntry[];
}) {
	// nothing to sign is not everything signed: the info still has to be read
	const allSigned = documents.length > 0 && documents.every((document) => document.signed);
	const signs = new Set(documents.map((document) => document.id));
	const signed = new Set(documents.filter((d) => d.signed).map((d) => d.id));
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
		if ('documentId' in item)
			return signed.has(item.documentId)
				? [documentStep(item.documentId)]
				: [documentStep(item.documentId), signStep(item.documentId)];
		if (item.step === 'AGE' && ofAge === undefined) return [];
		if ((item.step === 'GUARDIAN_SHEET' || item.step === 'GUARDIAN_POST') && !guardians) return [];
		// sending the sheet: where it goes, the guide, then the sheet to print and saying it went
		if (item.step === 'GUARDIAN_POST') return postSteps ? ['address', 'guide', 'post'] : [];
		return [STEP_KEYS[item.step]];
	});
	const done: Record<DocumentStep, boolean> = {
		info: !rereading && (read || allSigned),
		details: details !== undefined && confirmedDetails === details,
		age: confirmedOfAge === ofAge,
		guardians: guardians?.issued ?? true,
		address: guardians ? guardians.posted || !!guardians.addressSeen : true,
		guide: guardians ? guardians.posted || !!guardians.guideSeen : true,
		post: guardians?.posted ?? true,
		done: false
	};
	for (const document of documents) {
		done[documentStep(document.id)] = document.signed || !!document.filled;
		done[signStep(document.id)] = document.signed;
	}
	// every step, for the overview: the shown ones end at the open one
	return { ...shownSteps({ steps, done, last: 'done' }), all: steps };
}
