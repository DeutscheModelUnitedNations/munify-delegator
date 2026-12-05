import { versionHash } from './fingerprint';
import { documentContentSchemaFor, linkedDocumentIdsOf, type DocumentKind } from './schema';

/**
 * Whether publishing the draft would make a version equal to the current one: the same hash as the
 * server computes it on publish (title, text as published, the linked reference documents'
 * current versions). False without a current version, for a draft that cannot be published, or
 * when a linked document has no published version (`referenceHashes`: id → current hash).
 */
export async function draftIsPublished({
	kind,
	title,
	content,
	currentHash,
	referenceHashes
}: {
	kind: DocumentKind;
	title: string;
	content: unknown;
	currentHash: string | undefined;
	referenceHashes: ReadonlyMap<string, string>;
}) {
	if (!currentHash) return false;
	const parsed = documentContentSchemaFor(kind).safeParse(content);
	if (!parsed.success) return false;
	const referenced = linkedDocumentIdsOf(parsed.data).map((id) => referenceHashes.get(id));
	if (referenced.some((hash) => hash === undefined)) return false;
	const hash = await versionHash({
		content: parsed.data,
		title,
		referencedHashes: referenced.filter((hash) => hash !== undefined)
	});
	return hash === currentHash;
}
