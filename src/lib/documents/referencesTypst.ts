import {
	escapeTypstText as escapeText,
	typstFooter,
	typstPreamble,
	type TypstBrand
} from '#lib/helpers/typstTemplate';
import { shortHash } from './fingerprint';

/**
 * The informational documents signed ones refer to (terms, privacy notice), in the versions they
 * pinned, as Typst: at the end of the guardians' document and of the one PDF a person downloads of
 * everything they signed (`renderReferencesPdf`). For reading only; nothing is signed in them.
 */

export type ReferenceDocument = {
	title: string;
	number: number;
	hash: string;
	/** Its text, placeholders filled: Typst markup (`guardianDocumentBody`). */
	body: string;
};

export type ReferenceLabels = {
	/** "Fassung" */
	version: string;
	/** Above them all. */
	references: string;
};

/** The section: its heading, then each document under its title with version and hash. */
export function typstReferences({
	references,
	labels
}: {
	references: readonly ReferenceDocument[];
	labels: ReferenceLabels;
}) {
	if (references.length === 0) return '';
	const documents = references
		.map((reference) => {
			const meta = escapeText(
				`${labels.version} ${reference.number} · ${shortHash(reference.hash)}`
			);
			// version beside the title where it fits, else on the line below
			return `#heading(level: 2)[${escapeText(reference.title)} #h(1fr) #box(text(size: 8.5pt, weight: "regular", fill: dmun-muted)[${meta}])]

${reference.body}`;
		})
		.join('\n\n');
	return `#heading(level: 1)[${escapeText(labels.references)}]

${documents}`;
}

/** The section as a PDF of its own, to go after the signed documents' PDFs. */
export function referencesToTypst({
	brand,
	lang,
	conference,
	references,
	labels
}: {
	brand: TypstBrand;
	lang: string;
	conference: string;
	references: readonly ReferenceDocument[];
	labels: ReferenceLabels;
}) {
	return `${typstPreamble({ brand, lang })}
#set par(leading: 0.62em)
#show par: set block(spacing: 1.15em)
#set page(paper: "a4", margin: (x: 25mm, top: 22mm, bottom: 30mm),
  footer: ${typstFooter({
		left: [conference, labels.references].map(escapeText).join(' · '),
		pageNumber: false
	})})

${typstReferences({ references, labels })}
`;
}
