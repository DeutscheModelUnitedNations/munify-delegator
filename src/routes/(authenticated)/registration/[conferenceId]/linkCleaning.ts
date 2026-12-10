/** Decodes a path segment, or keeps it as it is when it is not valid percent-encoding. */
function decodedSegment(segment: string) {
	try {
		return decodeURIComponent(segment);
	} catch {
		return segment;
	}
}

/**
 * The same link without the whitespace pasting it from a mail or messenger left in it (a leading
 * `%20` before the conference id, a line break before `code=`), or undefined when it has none.
 * Such a link used to name a conference that does not exist and lose its entry code (#779).
 */
export function cleanedLinkHref(url: URL): string | undefined {
	const segments = url.pathname.split('/').map((segment) => {
		const trimmed = decodedSegment(segment).trim();
		return trimmed === decodedSegment(segment) ? segment : encodeURIComponent(trimmed);
	});
	const query = new URLSearchParams();
	let changed = false;
	for (const [key, value] of url.searchParams) {
		const cleanKey = key.trim();
		const cleanValue = value.trim();
		if (cleanKey !== key || cleanValue !== value) changed = true;
		if (cleanKey) query.append(cleanKey, cleanValue);
	}
	const pathname = segments.join('/');
	if (pathname === url.pathname && !changed) return undefined;
	const search = query.size ? `?${query}` : '';
	return `${pathname}${search}`;
}
