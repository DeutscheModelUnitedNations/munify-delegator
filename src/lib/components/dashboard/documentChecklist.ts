import { m } from '#lib/paraglide/messages';
import { documentsAdministrativeStatus } from '#lib/documents/status';
import { asDocumentStatus } from '#lib/components/documents/labels';

type Step = { task: string; status: 'DONE' | 'PROBLEM' | 'PENDING' | 'NOT_YET_POSSIBLE' };

/**
 * The application documents as steps of the personal status: one per document the person signs,
 * by its title; one "documents" step until they are unlocked or while none is published.
 */
export function documentChecklist({
	unlocked,
	entries,
	titleOf
}: {
	unlocked: boolean;
	/** The person's statuses (`documentStatuses`), in the documents' order. */
	entries: readonly { documentId: string; status: string }[];
	titleOf: (documentId: string) => string | undefined;
}): Step[] {
	if (!unlocked) return [{ task: m.documentsTitle(), status: 'NOT_YET_POSSIBLE' }];
	const steps = entries
		.map((entry) => ({ ...entry, status: asDocumentStatus(entry.status) }))
		.filter((entry) => entry.status !== 'NOT_REQUIRED')
		.map((entry): Step => ({
			task: titleOf(entry.documentId) ?? m.documentsTitle(),
			status: documentsAdministrativeStatus(entry.status)
		}));
	return steps.length > 0 ? steps : [{ task: m.documentsTitle(), status: 'PENDING' }];
}
