import type { DocumentFacts } from '#lib/documents/conditions';
import { guardianDocumentBody } from '#lib/documents/documentTypst';
import type { DocumentPlaceholderValues } from '#lib/documents/fingerprint';
import type { ReferenceDocument } from '#lib/documents/referencesTypst';
import { parseDocumentContent } from '#lib/documents/schema';
import { m } from '#lib/paraglide/messages';

/** What the referenced documents print, without loading or rendering anything (`./referencesPdf`). */

/** A version of a document the signed ones refer to. */
export type ReferencedVersion = { title: string; number: number; hash: string; content: unknown };

/** The versions as the person saw them when signing: placeholders filled, for reading only. */
export function referenceDocumentsOf({
	versions,
	facts,
	placeholders
}: {
	versions: readonly ReferencedVersion[];
	facts: DocumentFacts;
	placeholders: DocumentPlaceholderValues;
}): ReferenceDocument[] {
	return versions.map((version) => ({
		title: version.title,
		number: version.number,
		hash: version.hash,
		body: guardianDocumentBody({
			content: parseDocumentContent(version.content),
			facts,
			answers: {},
			placeholders,
			labels: { notAnswered: m.documentPdfNotAnswered() },
			headingShift: 2
		})
	}));
}

export const referenceLabels = () => ({
	version: m.documentPdfVersion(),
	references: m.documentPdfReferences()
});
