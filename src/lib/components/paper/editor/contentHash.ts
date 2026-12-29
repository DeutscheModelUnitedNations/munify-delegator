import { logger } from '#lib/logger';

/** JSON with every object's keys sorted: Postgres `jsonb` reorders keys, so plain `JSON.stringify` of the stored and the editor's content differ for the same document. */
const canonicalJson = (value: unknown): string =>
	JSON.stringify(value, (_key, v: unknown) =>
		v && typeof v === 'object' && !Array.isArray(v)
			? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
			: v
	);

/** SHA-256 through Web Crypto: a WebAssembly hash threw in browsers that have none (#898). */
export const hashEditorContent = async (content: unknown) => {
	const bytes = new TextEncoder().encode(canonicalJson(content));
	const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
	return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
};

/**
 * Whether the content is the one the hash was made of. Content that cannot be hashed counts as
 * different, so the paper reads as changed and stays savable.
 */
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
	try {
		return (await hashEditorContent(content)) === hash;
	} catch (error) {
		logger.warn('Hashing the editor content failed', error);
		return false;
	}
};
