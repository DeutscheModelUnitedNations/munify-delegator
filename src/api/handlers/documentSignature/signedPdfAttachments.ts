import type { EmailAttachment } from '../email/mailTransport';

/** A valid signature as the confirmation mail sees it. */
export interface SignatureForMail {
	via: 'DIGITAL' | 'PAPER';
	/** The rendered PDF; none while it is being rendered, never for a paper signature. */
	pdfFile: { key: string; fileName: string | null } | null;
	version: { title: string };
}

/** All PDFs of one mail together stay below what mail servers commonly take. */
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

/**
 * Whether the confirmation can go: every signature made in the app has its PDF. Until then the
 * sweep that renders the missing ones sends it.
 */
export function pdfsReady(signatures: readonly SignatureForMail[]) {
	return signatures.every((signature) => signature.via === 'PAPER' || signature.pdfFile !== null);
}

/** The PDFs as attachments; none when together they are too big (the mail links the page). */
export function attachmentsWithin(
	files: readonly { fileName: string; bytes: Uint8Array }[],
	max = MAX_ATTACHMENT_BYTES
): EmailAttachment[] {
	const total = files.reduce((sum, file) => sum + file.bytes.byteLength, 0);
	if (total > max) return [];
	return files.map((file) => ({
		filename: file.fileName,
		content: file.bytes,
		contentType: 'application/pdf'
	}));
}
