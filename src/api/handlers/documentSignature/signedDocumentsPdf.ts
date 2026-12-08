import { PDFDocument } from 'pdf-lib';
import { db } from '#api/db/db';
import { m } from '#lib/paraglide/messages';
import { withPageNumbers } from '#api/services/pageNumbers';
import { participationKindOf } from '#lib/documents/signature';
import { readStoredFile } from '../storedFile/storedFileService';
import { referenceDocumentsOf } from './referenceDocuments';
import { referencedVersions, renderReferencesPdf } from './referencesPdf';
import { isSnapshot, placeholdersOfSnapshot } from './signaturePdf';
import { fullName } from '#lib/helpers/fullName';

/**
 * The one PDF a person gets of everything they signed (`docs/architecture/documents.md`): the PDFs
 * of their valid signatures merged, in the order of the conference's document list. Paper
 * signatures have no PDF and are left out. Downloaded, it ends with the documents they refer to
 * (`renderReferencesPdf`), rendered then and never stored; the confirmation mail goes without.
 */

/** `files` as one PDF, page after page; a file that cannot be read is left out. */
export async function mergePdfs(files: readonly Uint8Array[]) {
	const merged = await PDFDocument.create();
	for (const file of files) {
		const source = await PDFDocument.load(file).catch(() => undefined);
		if (!source) continue;
		const pages = await merged.copyPages(source, source.getPageIndices());
		for (const page of pages) merged.addPage(page);
	}
	return merged.save();
}

/** The PDFs of signatures, in the list's order; whether any made in the app still waits for its own. */
export function signedPdfsInOrder<
	S extends {
		via: 'DIGITAL' | 'PAPER';
		pdfFile: { key: string } | null;
		document: { sortOrder: number };
	}
>(signatures: readonly S[]) {
	const pending = signatures.some(
		(signature) => signature.via === 'DIGITAL' && signature.pdfFile === null
	);
	const keys = signatures
		.toSorted((a, b) => a.document.sortOrder - b.document.sortOrder)
		.flatMap((signature) => (signature.pdfFile ? [signature.pdfFile.key] : []));
	return { pending, keys };
}

/** The merged PDF's file name, for a person. */
export const signedDocumentsFileName = (name: { givenName: string; familyName: string }) =>
	`${m.documentsSignedPdfName()} - ${fullName(name)}.pdf`;

/** `files` merged, the pages numbered through the whole file (`withPageNumbers`). */
const numberedMerge = async (files: readonly (Uint8Array | null | undefined)[]) =>
	withPageNumbers(await mergePdfs(files.flatMap((file) => (file ? [file] : []))));

/** The PDFs read from the bucket, merged; one that cannot be read is left out. */
export async function mergedStoredPdfs(keys: readonly string[]) {
	return numberedMerge(await Promise.all(keys.map((key) => readStoredFile(key))));
}

/** A person as their merged PDF needs them: their signatures, and what the references print. */
async function loadSigner(participantId: string) {
	return db.query.conferenceParticipant.findFirst({
		where: { id: participantId },
		columns: { id: true, conferenceId: true },
		with: {
			user: { columns: { givenName: true, familyName: true } },
			conference: { columns: { title: true } },
			delegationMember: { columns: { id: true } },
			singleParticipant: { columns: { id: true } },
			conferenceSupervisor: { columns: { plansOwnAttendenceAtConference: true } },
			documentSignatures: {
				where: { invalidatedAt: { isNull: true } },
				columns: { via: true, detailsSnapshot: true },
				with: {
					pdfFile: { columns: { key: true } },
					document: { columns: { sortOrder: true } },
					version: { columns: { referencedVersionIds: true } }
				}
			}
		}
	});
}

/** The documents the person's signed versions refer to, as a PDF of their own; null without any. */
async function referencesOf(signer: NonNullable<Awaited<ReturnType<typeof loadSigner>>>) {
	const versions = await referencedVersions(
		signer.documentSignatures.flatMap((signature) => signature.version.referencedVersionIds)
	);
	// as the person saw them when signing
	const snapshot = signer.documentSignatures[0]?.detailsSnapshot;
	return renderReferencesPdf({
		conferenceId: signer.conferenceId,
		conference: signer.conference.title,
		references: referenceDocumentsOf({
			versions,
			facts: {
				minor: isSnapshot(snapshot) && snapshot.minor,
				participation: participationKindOf(signer) ?? 'DELEGATE'
			},
			placeholders: placeholdersOfSnapshot(snapshot)
		})
	});
}

/**
 * A person's merged PDF, ending with the documents they refer to: `null` without any PDF to merge,
 * `pending` while a signature made in the app still waits for its own.
 */
export async function signedDocumentsPdf(
	participantId: string
): Promise<{ bytes: Uint8Array; fileName: string } | 'pending' | null> {
	const signer = await loadSigner(participantId);
	if (!signer) return null;
	const { pending, keys } = signedPdfsInOrder(signer.documentSignatures);
	if (pending) return 'pending';
	if (keys.length === 0) return null;
	const [signed, references] = await Promise.all([
		Promise.all(keys.map((key) => readStoredFile(key))),
		referencesOf(signer)
	]);
	return {
		bytes: await numberedMerge([...signed, references]),
		fileName: signedDocumentsFileName(signer.user)
	};
}

/** The merged PDF of whoever `userId` is in the conference, for their own download. */
export async function ownSignedDocumentsPdf({
	userId,
	conferenceId
}: {
	userId: string;
	conferenceId: string;
}) {
	const participant = await db.query.conferenceParticipant.findFirst({
		where: { userId, conferenceId },
		columns: { id: true }
	});
	return participant ? signedDocumentsPdf(participant.id) : null;
}
