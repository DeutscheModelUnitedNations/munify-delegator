import { db } from '#api/db/db';
import { compileTypst, withTempDir } from '#api/services/typst';
import { typstBrandingOf, type TypstBranding } from '#api/services/typstBranding';
import { referencesToTypst, type ReferenceDocument } from '#lib/documents/referencesTypst';
import { referenceLabels, type ReferencedVersion } from './referenceDocuments';

/**
 * The informational documents signed ones refer to, in the versions those pinned
 * (`referencedVersionIds`): loaded once each, set as Typst (`#lib/documents/referencesTypst`), for
 * the guardians' document and, as a PDF of their own, the end of the one PDF a person downloads.
 */

/** The versions `versionIds` name, each once, in the order they are first named. */
export async function referencedVersions(
	versionIds: readonly string[]
): Promise<ReferencedVersion[]> {
	const ids = [...new Set(versionIds)];
	if (ids.length === 0) return [];
	const versions = await db.query.conferenceDocumentVersion.findMany({
		where: { id: { in: ids } },
		columns: { id: true, title: true, number: true, hash: true, content: true }
	});
	return ids.flatMap((id) => versions.filter((version) => version.id === id));
}

/** The Typst source of the references, in the conference's brand and language (DMUN, German without). */
export function referencesSource({
	branding,
	conference,
	references
}: {
	branding: Pick<TypstBranding, 'brand' | 'lang'> | null | undefined;
	conference: string;
	references: readonly ReferenceDocument[];
}) {
	return referencesToTypst({
		brand: branding?.brand ?? 'dmun',
		lang: branding?.lang ?? 'de',
		conference,
		references,
		labels: referenceLabels()
	});
}

/**
 * The referenced documents as a PDF of their own, in the conference's design; null without any.
 * Rendered for each download, never stored.
 */
export async function renderReferencesPdf({
	conferenceId,
	conference,
	references
}: {
	conferenceId: string;
	conference: string;
	references: readonly ReferenceDocument[];
}) {
	if (references.length === 0) return null;
	return withTempDir({
		prefix: 'references-',
		run: async (dir) => {
			const branding = await typstBrandingOf({ conferenceId, dir });
			const source = referencesSource({ branding, conference, references });
			return new Uint8Array(await compileTypst({ dir, source }));
		}
	});
}
