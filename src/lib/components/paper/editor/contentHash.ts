import { md5 } from 'hash-wasm';

/** JSON with every object's keys sorted: Postgres `jsonb` reorders keys, so plain `JSON.stringify` of the stored and the editor's content differ for the same document. */
const canonicalJson = (value: unknown): string =>
	JSON.stringify(value, (_key, v: unknown) =>
		v && typeof v === 'object' && !Array.isArray(v)
			? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
			: v
	);

export const hashEditorContent = async (content: unknown) => {
	return await md5(canonicalJson(content));
};

export const compareEditorContentHash = async ({
	content,
	hash
}: {
	content: unknown;
	hash: string | undefined;
}) => {
	if (content === undefined || content === null || !hash) {
		return false;
	}
	const contentHash = await hashEditorContent(content);
	return contentHash === hash;
};
