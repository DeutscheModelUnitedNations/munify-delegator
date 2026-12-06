import { db } from '#api/db/db';
import { logger } from '#lib/logger';
import { m } from '#lib/paraglide/messages';
import { attachmentsWithin, pdfsReady, type SignatureForMail } from './signedPdfAttachments';
import { mergedStoredPdfs, signedDocumentsFileName, signedPdfsInOrder } from './signedDocumentsPdf';
import type { SnapshotUser } from '../email/dueEmails';
import {
	loadWording,
	renderNoticeEmail,
	sendByHand,
	type ConferenceWording
} from '../email/emailDelivery';

/**
 * The confirmation to a person who signed the last of their application documents
 * (`docs/plans/digital-documents.md`, "Signing"): the documents with the version and date signed,
 * their PDFs attached, and the page where they are. Sent once every PDF is rendered (else by the
 * sweep that renders the rest), once per round of signing (the subject key is the set of
 * signatures), logged like a mail sent by hand.
 */

const KIND = 'DOCUMENTS_SIGNED';

export interface DocumentsSignedNotice {
	conferenceId: string;
	conferenceTitle: string;
	/** A line per signed document, in the locale it is asked in. */
	documents: () => string[];
}

export const sampleDocumentsSigned = ({
	conferenceId,
	conferenceTitle
}: {
	conferenceId: string;
	conferenceTitle: string;
}): DocumentsSignedNotice => ({
	conferenceId,
	conferenceTitle,
	documents: () => [
		m.emailDocumentsSignedLine({ title: m.emailPreviewDocumentTitle(), version: 1, date: '' })
	]
});

const documentsPageUrl = ({ origin, conferenceId }: { origin: string; conferenceId: string }) =>
	`${origin}/dashboard/${conferenceId}/documents`;

export function renderDocumentsSignedEmail({
	recipient,
	notice,
	origin,
	wording
}: {
	recipient: SnapshotUser;
	notice: DocumentsSignedNotice;
	origin: string | undefined;
	wording: ConferenceWording;
}) {
	return renderNoticeEmail({
		kind: KIND,
		recipient,
		conferenceTitle: notice.conferenceTitle,
		wording,
		items: notice.documents,
		button: origin
			? () => ({
					label: m.emailAutoDocumentsSignedButton(),
					url: documentsPageUrl({ origin, conferenceId: notice.conferenceId })
				})
			: undefined
	});
}

/** Sends the confirmation of the person's valid signatures with their PDFs, once for this set of them. */
export async function sendDocumentsSignedEmail({
	participantId,
	origin
}: {
	participantId: string;
	origin: string | undefined;
}) {
	const participant = await db.query.conferenceParticipant.findFirst({
		where: { id: participantId },
		columns: { conferenceId: true },
		with: {
			conference: { columns: { title: true, timezone: true } },
			user: {
				columns: {
					id: true,
					email: true,
					givenName: true,
					familyName: true,
					locale: true,
					birthday: true
				}
			},
			documentSignatures: {
				where: { invalidatedAt: { isNull: true } },
				columns: { id: true, signedAt: true, via: true },
				with: {
					version: { columns: { title: true, number: true } },
					pdfFile: { columns: { key: true, fileName: true } },
					document: { columns: { sortOrder: true } }
				},
				orderBy: { signedAt: 'asc' }
			}
		}
	});
	if (!participant || participant.documentSignatures.length === 0) return;
	const signatures = participant.documentSignatures;
	if (!pdfsReady(signatures)) return;
	const { conference, user, conferenceId } = participant;
	const subjectKey = signatures.map((signature) => signature.id).join(',');
	if (await alreadySent({ conferenceId, userId: user.id, subjectKey })) return;
	const day = (date: Date) =>
		new Intl.DateTimeFormat(user.locale ?? 'de', {
			dateStyle: 'medium',
			timeZone: conference.timezone
		}).format(date);
	const notice: DocumentsSignedNotice = {
		conferenceId,
		conferenceTitle: conference.title,
		documents: () =>
			participant.documentSignatures.map((signature) =>
				m.emailDocumentsSignedLine({
					title: signature.version.title,
					version: signature.version.number,
					date: day(signature.signedAt)
				})
			)
	};
	const wording = await loadWording(conferenceId);
	const error = await sendByHand({
		conferenceId,
		kind: KIND,
		userId: user.id,
		subjectKey,
		to: user.email,
		sentById: null,
		render: async () => ({
			...(await renderDocumentsSignedEmail({ recipient: user, notice, origin, wording })),
			attachments: await mergedAttachment({ signatures, user })
		})
	});
	if (error !== undefined) logger.warn('Sending the signed documents mail failed', { error });
}

/** Whether this set of signatures was confirmed already (or is being), by the signing or the sweep. */
async function alreadySent({
	conferenceId,
	userId,
	subjectKey
}: {
	conferenceId: string;
	userId: string;
	subjectKey: string;
}) {
	const sent = await db.query.emailLog.findFirst({
		where: { conferenceId, userId, kind: KIND, subjectKey, status: { ne: 'FAILED' } },
		columns: { id: true }
	});
	return !!sent;
}

/** The signatures' PDFs merged into the one the person gets (`signedDocumentsPdf`), attached. */
async function mergedAttachment({
	signatures,
	user
}: {
	signatures: readonly (SignatureForMail & { document: { sortOrder: number } })[];
	user: { givenName: string; familyName: string };
}) {
	const { keys } = signedPdfsInOrder(signatures);
	if (keys.length === 0) return [];
	return attachmentsWithin([
		{ fileName: signedDocumentsFileName(user), bytes: await mergedStoredPdfs(keys) }
	]);
}
