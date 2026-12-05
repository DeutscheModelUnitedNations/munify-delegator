import type { GuideNode } from '#lib/guide/document';
import { DOCUMENT_PLACEHOLDERS, type DocumentContent, type DocumentPlaceholder } from './schema';

/** JSON with object keys sorted, so equal content gives equal text whatever built it. */
export function canonicalJson(value: unknown): string {
	if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
	if (value !== null && typeof value === 'object')
		return `{${Object.entries(value)
			.filter(([, v]) => v !== undefined)
			.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
			.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`)
			.join(',')}}`;
	return JSON.stringify(value);
}

async function sha256Hex(text: string) {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * The hash a signature names: the version's text and the hashes of the reference documents it
 * pins, so a signed PDF proves which terms were linked.
 */
export function versionHash({
	content,
	title,
	referencedHashes
}: {
	content: DocumentContent;
	title: string;
	referencedHashes: readonly string[];
}) {
	return sha256Hex(canonicalJson({ title, content, referenced: [...referencedHashes].sort() }));
}

/** The first characters of a hash, as printed on the guardian sheet. */
export const shortHash = (hash: string) => hash.slice(0, 8);

export type DocumentPlaceholderValues = Readonly<Record<DocumentPlaceholder, string>>;

/** What a signature was given on: what the placeholders printed, and whether the person is a minor. */
export type DetailsSnapshot = { placeholders: DocumentPlaceholderValues; minor: boolean };

/** The placeholders a document prints. */
export function placeholdersOf(content: DocumentContent): DocumentPlaceholder[] {
	const found = new Set<DocumentPlaceholder>();
	const visit = (node: GuideNode) => {
		const name = node.attrs?.name;
		if (node.type === 'placeholder')
			for (const placeholder of DOCUMENT_PLACEHOLDERS)
				if (placeholder === name) found.add(placeholder);
		for (const child of node.content ?? []) visit(child);
	};
	for (const node of content.content ?? []) visit(node);
	return [...found];
}

/**
 * Whether a signature no longer matches the person: a placeholder the document prints reads
 * differently now, or the minor status changed (which changes what the document asks).
 */
export function detailsChanged({
	signedOn,
	now,
	printed
}: {
	signedOn: DetailsSnapshot;
	now: DetailsSnapshot;
	printed: readonly DocumentPlaceholder[];
}) {
	return (
		signedOn.minor !== now.minor ||
		printed.some((name) => signedOn.placeholders[name] !== now.placeholders[name])
	);
}
