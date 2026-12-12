/** Whether a TipTap document (or any node of one) contains any non-whitespace text. */
export function hasTextContent(node: unknown): boolean {
	if (typeof node !== 'object' || node === null) return false;
	if ('text' in node && typeof node.text === 'string' && node.text.trim() !== '') return true;
	return 'content' in node && Array.isArray(node.content) && node.content.some(hasTextContent);
}
