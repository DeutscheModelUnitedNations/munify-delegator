import { m } from '#lib/paraglide/messages';
import { client } from '#lib/api/rumbleClient/client';
import { downloadCompleteCertificate } from '#lib/utils/pdfGenerator';
import { toast } from 'svelte-sonner';
import { resolveDocumentLayout } from '#lib/helpers/documentLayout';
import { planCertificateDownload, type CertificateData } from './certificateDownload';

/**
 * A participant's own certificate as the dashboard and the certificate widget in the chat offer
 * it: the conference's template, read live (the dashboard has the conference cached already, so
 * the first answer lacks the template until the network's arrives, and a one-shot read would keep
 * that first one), and their signed details.
 */
export async function fetchOwnCertificate({
	conferenceId,
	userId
}: {
	conferenceId: string;
	userId: string;
}) {
	const [conference, signed] = await Promise.all([
		client.liveQuery.conference({
			__args: { id: conferenceId },
			certificateFile: { url: true },
			documentLayouts: true,
			qrCorporateDesign: true,
			title: true
		}),
		client.query.getCertificate({
			__args: { conferenceId, userId },
			code: true,
			fullName: true,
			sessions: true
		})
	]);
	return {
		get certificate(): CertificateData {
			return {
				templateUrl: conference.certificateFile?.url ?? null,
				title: conference.title,
				code: signed.code,
				fullName: signed.fullName,
				sessions: signed.sessions
			};
		},
		get documentLayouts() {
			return conference.documentLayouts;
		},
		get corporate() {
			return conference.qrCorporateDesign ?? true;
		}
	};
}

export type OwnCertificate = Awaited<ReturnType<typeof fetchOwnCertificate>>;

/** Downloads the certificate as a PDF; a toast says so when the signed details are missing. */
// fallow-ignore-next-line complexity
export async function downloadOwnCertificate({
	own,
	userId
}: {
	own: OwnCertificate | undefined;
	userId: string;
}) {
	const download = planCertificateDownload({ certificate: own?.certificate, userId });
	if (download.kind === 'incomplete') toast.error(m.certificateDownloadError());
	if (download.kind !== 'ready') return;
	await downloadCompleteCertificate({
		data: download.holder,
		certificate: download.content,
		fileName: download.filename,
		layout: resolveDocumentLayout({ document: 'certificate', stored: own?.documentLayouts }),
		corporate: own?.corporate ?? true
	});
}
