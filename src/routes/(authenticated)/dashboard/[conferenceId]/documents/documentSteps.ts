import { shownSteps } from '#lib/components/flowSteps/shownSteps';

/**
 * The steps of the application documents (`docs/plans/digital-documents.md`, "Participant flow"):
 * a fixed frame (what follows, the printed details, the age), then one step per document the
 * person signs, in order, then for a minor whose documents ask for guardians their sheet and
 * sending it, then everything signed.
 */
export type DocumentStep =
	'info' | 'details' | 'age' | `document:${string}` | 'guardians' | 'post' | 'done';

export const documentStep = (id: string): DocumentStep => `document:${id}`;

export function documentSteps({
	read,
	details,
	confirmedDetails,
	ofAge,
	confirmedOfAge,
	documents,
	guardians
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
}) {
	const allSigned = documents.every((document) => document.signed);
	const steps: DocumentStep[] = [
		'info',
		'details',
		...(ofAge === undefined ? [] : ['age' as const]),
		...documents.map((document) => documentStep(document.id)),
		...(guardians ? ['guardians' as const, 'post' as const] : []),
		'done'
	];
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
