import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { db } from '#api/db/db';
import { compileTypst } from '#api/services/typst';
import { typstBrandingOf } from '#api/services/typstBranding';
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
	const dir = await mkdtemp(join(tmpdir(), 'references-'));
	try {
		const branding = await typstBrandingOf({ conferenceId, dir });
		const source = referencesToTypst({
			brand: branding?.brand ?? 'dmun',
			lang: branding?.lang ?? 'de',
			conference,
			references,
			labels: referenceLabels()
		});
		return new Uint8Array(await compileTypst({ dir, source }));
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
}
