/** The bytes of a base64 text, as the API answers a PDF. */
export function base64Bytes(text: string): Uint8Array {
	return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
}

/** The file an invitation letter downloads as, named after its recipient. */
export function letterFileName(recipientName: string) {
	const name = recipientName
		.normalize('NFKD')
		.replace(/\p{M}/gu, '')
		.replace(/[^\p{L}\p{N}]+/gu, '_')
		.replace(/^_+|_+$/g, '');
	return `invitation_letter${name ? `_${name}` : ''}.pdf`;
}
