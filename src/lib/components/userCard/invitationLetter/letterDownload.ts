/** The bytes of a base64 text, as the API answers a PDF. */
export function base64Bytes(text: string): Uint8Array {
	return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
}

import type { LetterKind } from '#lib/helpers/letterKinds';

const FILE_PREFIXES: Record<LetterKind, string> = {
	INVITATION: 'invitation_letter',
	REGISTRATION_CONFIRMATION: 'registration_confirmation',
	EXEMPTION_REQUEST: 'exemption_request'
};

/** The file a letter downloads as, named after its kind and recipient. */
export function letterFileName({
	kind,
	recipientName
}: {
	kind: LetterKind;
	recipientName: string;
}) {
	const name = recipientName
		.normalize('NFKD')
		.replace(/\p{M}/gu, '')
		.replace(/[^\p{L}\p{N}]+/gu, '_')
		.replace(/^_+|_+$/g, '');
	return `${FILE_PREFIXES[kind]}${name ? `_${name}` : ''}.pdf`;
}
