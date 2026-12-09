import type { ParticipantCertificateData } from '#lib/utils/pdfGenerator';

/** A template the API returns as null is passed on to the PDF generator as "use the default". */
export function templateOrDefault(template: string | null | undefined): string | undefined {
	return template ?? undefined;
}

/**
 * A code as long as a real one, in the alphabet signed codes are written in, so a test print's QR
 * code is as dense as a real one. It is signed by nobody: scanned, it is refused.
 */
const testPrintCode = (length: number) => {
	const chars = '0123456789ABCDEFGHJKLMNPQRSTUVWX';
	return Array.from({ length }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join(
		''
	);
};

/** The made-up holder of a test certificate, with a code as long as a real one and a few sessions. */
export function testPrintCertificate(sessions: string[]): ParticipantCertificateData {
	return {
		fullName: 'Antonio Guterres',
		code: testPrintCode(350),
		sessions
	};
}

/** The conference's stored layouts with the certificate's being edited (`draft`) in place of its own. */
export function layoutsWithDraft({ stored, draft }: { stored: unknown; draft?: unknown }) {
	if (draft === undefined) return stored;
	return { ...(typeof stored === 'object' && stored !== null ? stored : {}), certificate: draft };
}
