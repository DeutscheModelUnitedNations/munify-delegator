/**
 * Whether a TipTap document (or any node of one) contains any non-whitespace text the editor
 * shows: only text nodes carry it, a `text` on any other node is ignored.
 */
export function hasTextContent(node: unknown): boolean {
	if (typeof node !== 'object' || node === null) return false;
	if ('type' in node && node.type === 'text') {
		return 'text' in node && typeof node.text === 'string' && node.text.trim() !== '';
	}
	return 'content' in node && Array.isArray(node.content) && node.content.some(hasTextContent);
}
