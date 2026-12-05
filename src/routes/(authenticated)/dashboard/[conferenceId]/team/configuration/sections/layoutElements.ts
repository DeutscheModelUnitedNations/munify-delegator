import { m } from '#lib/paraglide/messages';
import type { ElementOf } from '#lib/helpers/documentLayout';

/** Every element of the certificate. */
export type LayoutElement = ElementOf<'certificate'>;

/** What the layout editor calls each element. */
export const elementLabel: Record<LayoutElement, () => string> = {
	name: () => m.certificateLayoutName(),
	sessions: () => m.certificateLayoutSessions(),
	qr: () => m.certificateLayoutQr()
};

/**
 * The made-up content the editor shows in each element, line by line. The sessions are the
 * conference's own (`certificateSampleSessions`), which the editor is given.
 */
export const elementSample: Record<LayoutElement, () => string[]> = {
	name: () => ['Antonio Guterres'],
	sessions: () => [],
	qr: () => [m.certificateVerify()]
};

/**
 * The sessions a certificate of the conference can list, as the certificate names them: those the
 * team keeps on the certificates, in the order they started, unnamed ones left out
 * (`certificateSessions` on the server).
 */
export function certificateSampleSessions(
	sessions: readonly { occasion: string; startedAt: Date; showOnCertificate: boolean }[]
): string[] {
	return sessions
		.filter((session) => session.showOnCertificate && session.occasion.trim())
		.toSorted((a, b) => a.startedAt.getTime() - b.startedAt.getTime())
		.map((session) => session.occasion.trim());
}
