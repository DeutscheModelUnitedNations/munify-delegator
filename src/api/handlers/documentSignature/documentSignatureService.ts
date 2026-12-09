import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { and, eq, inArray, isNull, lt } from 'drizzle-orm';
import { db, schema } from '#api/db/db';
import {
	documentProgressPubsub,
	documentSignaturePubsub,
	guardianSheetPubsub,
	participantDocumentReviewPubsub
} from '#api/pubsub';
import { apiError, isUniqueViolationOn } from '#api/services/errors';
import { withPageNumbers } from '#api/services/pageNumbers';
import { compileTypst, withTempDir } from '#api/services/typst';
import { typstBrandingOf } from '#api/services/typstBranding';
import { answersSchemaFor, rawAnswersSchema } from '#lib/documents/answers';
import type { Answers, DocumentFacts } from '#lib/documents/conditions';
import { signedDocumentToTypst } from '#lib/documents/documentTypst';
import { detailsChanged, placeholdersOf, type DetailsSnapshot } from '#lib/documents/fingerprint';
import { placeholderValues } from '#lib/documents/placeholders';
import { parseDocumentContent, type DocumentContent } from '#lib/documents/schema';
import {
	participationKindOf,
	signatureSvg,
	signerNameMatches,
	type SignatureStrokes
} from '#lib/documents/signature';
import { documentApplies } from '#lib/documents/status';
import { ofAgeAtConference } from '#lib/helpers/ageChecker';
import { logger } from '#lib/logger';
import { m } from '#lib/paraglide/messages';
import { readStoredFile, storeGeneratedFile } from '../storedFile/storedFileService';
import { sendDocumentsSignedEmail } from './documentsSignedEmail';
import { supersedeSheetsOf } from './guardianSheetService';
import { isSnapshot, signaturePdfInput } from './signaturePdf';
import { signableOf, signingRefusal, situationAnswer } from './signable';
/**
 * Signing a conference's documents (`docs/plans/digital-documents.md`, "Signing"). Callers have
 * checked who signs: the person themselves, never while impersonated (`documentSignaturePermissions`).
 */
const PARTICIPANT_COLUMNS = {
	columns: { id: true, conferenceId: true, userId: true },
	with: {
		user: {
			columns: {
				givenName: true,
				familyName: true,
				birthday: true,
				street: true,
				apartment: true,
				zip: true,
				city: true,
				country: true
			}
		},
		conference: {
			columns: {
				title: true,
				longTitle: true,
				startConference: true,
				ageOfMajority: true,
				endConference: true,
				timezone: true,
				feeAmount: true,
				currency: true,
				bankAccountHolder: true,
				bankName: true,
				iban: true,
				bic: true,
				postalName: true,
				postalStreet: true,
				postalApartment: true,
				postalZip: true,
				postalCity: true,
				postalCountry: true,
				unlockDocuments: true
			}
		},
		delegationMember: { columns: { id: true } },
		singleParticipant: { columns: { id: true } },
		conferenceSupervisor: { columns: { plansOwnAttendenceAtConference: true } }
	}
} as const;
async function loadParticipant(participantId: string) {
	return db.query.conferenceParticipant.findFirst({
		where: { id: participantId },
		...PARTICIPANT_COLUMNS
	});
}
type LoadedParticipant = NonNullable<Awaited<ReturnType<typeof loadParticipant>>>;
/** What a person's documents depend on: their facts and what the placeholders print for them. */
function situationOf(participant: LoadedParticipant) {
	const participation = participationKindOf(participant);
	// below the conference's age of majority, or without a birthday
	const minor = !ofAgeAtConference({
		startConference: participant.conference.startConference,
		dateOfBirth: participant.user.birthday,
		ageOfMajority: participant.conference.ageOfMajority
	});
	const placeholders = placeholderValues({
		user: participant.user,
		conference: participant.conference
	});
	const facts: DocumentFacts | undefined = participation ? { minor, participation } : undefined;
	return {
		participation,
		facts,
		placeholders,
		snapshot: { placeholders, minor } satisfies DetailsSnapshot,
		/** Without a birthday nobody knows which questions apply. */
		birthdayKnown: !!participant.user.birthday
	};
}
/** The facts and printed details of the caller's part in a conference, for the participant flow. */
export async function documentSituation(participantId: string) {
	const participant = await loadParticipant(participantId);
	if (!participant) throw apiError({ code: 'NOT_FOUND', message: m.userNotInConference() });
	return situationAnswer({
		unlocked: participant.conference.unlockDocuments,
		...situationOf(participant)
	});
}
/** The published version a person signs now: the document's current one, if it asks them. */
async function signableVersion({
	participant,
	documentId,
	facts
}: {
	participant: LoadedParticipant;
	documentId: string;
	facts: DocumentFacts | undefined;
}) {
	const document = await db.query.conferenceDocument.findFirst({
		where: { id: documentId, conferenceId: participant.conferenceId },
		columns: { kind: true, audience: true, conditionFacts: true, paperOnly: true },
		with: { currentVersion: { columns: { id: true, content: true, number: true, hash: true } } }
	});
	const signable = signableOf({
		unlocked: participant.conference.unlockDocuments,
		document,
		facts,
		byTeam: false
	});
	if ('refusal' in signable) throw SIGN_REFUSALS[signable.refusal]();
	return { ...signable, content: parseDocumentContent(signable.version.content) };
}
const SIGN_REFUSALS = {
	locked: () => apiError({ code: 'FORBIDDEN', message: m.documentsLocked() }),
	missing: () => apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() }),
	notForYou: () => apiError({ code: 'FORBIDDEN', message: m.documentNotForYou() }),
	paperOnly: () => apiError({ code: 'FORBIDDEN', message: m.documentPaperOnly() })
};

/** The team records for someone else: the document is not for *them*. */
const RECORD_REFUSALS = {
	...SIGN_REFUSALS,
	notForYou: () => apiError({ code: 'FORBIDDEN', message: m.documentNotForThem() })
};
/** Keeps the answers given so far, for the version on screen; nothing is checked but their shape. */
export async function saveDocumentProgress({
	participantId,
	documentId,
	versionId,
	answers
}: {
	participantId: string;
	documentId: string;
	versionId: string;
	answers: Answers;
}) {
	const participant = await loadParticipant(participantId);
	if (!participant) throw apiError({ code: 'NOT_FOUND', message: m.userNotInConference() });
	const { version } = await signableVersion({
		participant,
		documentId,
		facts: situationOf(participant).facts
	});
	if (version.id !== versionId)
		throw apiError({ code: 'CONFLICT', message: m.documentVersionOutdated() });
	const values = { answers: rawAnswersSchema.parse(answers), versionId };
	const [row] = await db
		.insert(schema.documentProgress)
		.values({ participantId, documentId, ...values })
		.onConflictDoUpdate({
			target: [schema.documentProgress.participantId, schema.documentProgress.documentId],
			set: { ...values, updatedAt: new Date() }
		})
		.returning({ id: schema.documentProgress.id });
	documentProgressPubsub.updated(row.id);
	documentProgressPubsub.created();
	return row.id;
}
/**
 * Writes a valid signature and drops the saved answers it was signed from. A second valid one of
 * the person for the document answers CONFLICT.
 */
async function insertSignature(values: typeof schema.documentSignature.$inferInsert) {
	let signatureId: string;
	try {
		signatureId = await db.transaction(async (tx) => {
			const [signature] = await tx
				.insert(schema.documentSignature)
				.values(values)
				.returning({ id: schema.documentSignature.id });
			await tx
				.delete(schema.documentProgress)
				.where(
					and(
						eq(schema.documentProgress.participantId, values.participantId),
						eq(schema.documentProgress.documentId, values.documentId)
					)
				);
			return signature.id;
		});
	} catch (error) {
		if (isUniqueViolationOn({ error, column: 'document_signature_valid_key' }))
			throw apiError({ code: 'CONFLICT', message: m.documentAlreadySigned() });
		throw error;
	}
	documentSignaturePubsub.created();
	documentProgressPubsub.removed();
	return signatureId;
}
/** The birthday and every detail the document prints are known. */
const detailsComplete = ({
	situation,
	content
}: {
	situation: ReturnType<typeof situationOf>;
	content: DocumentContent;
}) =>
	situation.birthdayKnown &&
	placeholdersOf(content).every((name) => !!situation.placeholders[name]);

function signingError({
	refusal,
	name
}: {
	refusal: ReturnType<typeof signingRefusal>;
	name: string;
}) {
	if (refusal === 'outdated')
		return apiError({ code: 'CONFLICT', message: m.documentVersionOutdated() });
	if (refusal === 'details')
		return apiError({ code: 'INVALID_INPUT', message: m.documentDetailsIncomplete() });
	if (refusal === 'name')
		return apiError({ code: 'INVALID_INPUT', message: m.documentSignerNameMismatch({ name }) });
	return apiError({ code: 'INVALID_INPUT', message: m.documentAnswersIncomplete() });
}

/** The browser's own description, cut to a length worth keeping. */
const clipped = (userAgent: string | null) => userAgent?.slice(0, 500) ?? null;

/** Stores the drawn signature as SVG; null when the person signs with their typed name alone. */
async function storeSignatureImage({
	userId,
	strokes
}: {
	userId: string;
	strokes: SignatureStrokes | null;
}) {
	if (!strokes) return null;
	return storeGeneratedFile({
		userId,
		purpose: 'documents/signature',
		fileName: 'signature.svg',
		mimeType: 'image/svg+xml',
		bytes: new TextEncoder().encode(signatureSvg(strokes))
	});
}

/**
 * Signs the current version with the answers, the typed name and, unless the person cannot draw,
 * the drawn strokes. The signature counts as soon as it is stored; its PDF follows (and is made
 * again by `renderMissingSignaturePdfs` when that fails).
 */
export async function signDocument({
	participantId,
	documentId,
	versionId,
	answers,
	signerName,
	strokes,
	ip,
	userAgent,
	origin,
	kioskSessionId = null
}: {
	participantId: string;
	documentId: string;
	versionId: string;
	answers: Answers;
	signerName: string;
	/** Null when the person signs with their typed name alone (cannot draw). */
	strokes: SignatureStrokes | null;
	ip: string | null;
	userAgent: string | null;
	origin: string | undefined;
	/** The kiosk session it is signed in, on a device of the team (`kioskSession`). */
	kioskSessionId?: string | null;
}) {
	const participant = await loadParticipant(participantId);
	if (!participant) throw apiError({ code: 'NOT_FOUND', message: m.userNotInConference() });
	const situation = situationOf(participant);
	const { version, content, facts } = await signableVersion({
		participant,
		documentId,
		facts: situation.facts
	});
	const checked = answersSchemaFor({ content, facts }).safeParse(answers);
	const refusal = signingRefusal({
		outdated: version.id !== versionId,
		detailsComplete: detailsComplete({ situation, content }),
		answersValid: checked.success,
		nameMatches: signerNameMatches({
			typed: signerName,
			givenName: participant.user.givenName,
			familyName: participant.user.familyName
		})
	});
	if (refusal || !checked.success)
		throw signingError({ refusal, name: situation.placeholders.Name });

	const signatureFileId = await storeSignatureImage({ userId: participant.userId, strokes });
	const signatureId = await insertSignature({
		participantId,
		documentId,
		versionId,
		via: 'DIGITAL',
		answers: checked.data,
		signerName: signerName.trim().replace(/\s+/g, ' '),
		signatureFileId,
		signedAt: new Date(),
		ip,
		userAgent: clipped(userAgent),
		detailsSnapshot: situation.snapshot,
		kioskSessionId
	});
	await renderSignaturePdf(signatureId);
	await sendConfirmationOnceDone({ participantId, origin });
	return signatureId;
}
/** Sends the confirmation once every document the person signs is signed; never fails the signing. */
async function sendConfirmationOnceDone({
	participantId,
	origin
}: {
	participantId: string;
	origin: string | undefined;
}) {
	try {
		const open = await openDocumentIds(participantId);
		if (open.length === 0) await sendDocumentsSignedEmail({ participantId, origin });
	} catch (error) {
		logger.warn('Confirming the signed documents by mail failed', { participantId, error });
	}
}
/** The documents a person signs that have no valid signature of theirs. */
async function openDocumentIds(participantId: string) {
	const participant = await loadParticipant(participantId);
	if (!participant) return [];
	const { facts } = situationOf(participant);
	const documents = await db.query.conferenceDocument.findMany({
		where: { conferenceId: participant.conferenceId, kind: 'SIGNED' },
		columns: {
			id: true,
			kind: true,
			audience: true,
			conditionFacts: true,
			currentVersionId: true
		}
	});
	const signed = await db.query.documentSignature.findMany({
		where: { participantId, invalidatedAt: { isNull: true } },
		columns: { documentId: true }
	});
	const signedIds = new Set(signed.map((signature) => signature.documentId));
	return documents
		.filter((document) =>
			documentApplies({
				kind: document.kind,
				audience: document.audience,
				conditionFacts: document.conditionFacts,
				published: !!document.currentVersionId,
				participation: facts?.participation,
				minor: facts?.minor
			})
		)
		.filter((document) => !signedIds.has(document.id))
		.map((document) => document.id);
}
/**
 * Renders a signature's PDF (the text as signed, then the proof) and stores it. A failure is
 * logged and left to the sweep: the signature counts without its PDF.
 */
async function renderSignaturePdf(signatureId: string) {
	const signature = await loadSignatureForPdf(signatureId);
	if (!signature) return null;
	if (signature.pdfFileId) return signature.pdfFileId;
	try {
		return await withTempDir({
			prefix: 'document-signature-',
			run: async (dir) => {
				const source = await signatureSource({ signature, dir });
				const pdf = await compileTypst({ dir, source });
				return await storeSignaturePdf({
					signature,
					pdf: await withPageNumbers(new Uint8Array(pdf))
				});
			}
		});
	} catch (error) {
		logger.warn('Rendering a signed document failed', { signatureId, error: String(error) });
		return null;
	}
}

function loadSignatureForPdf(signatureId: string) {
	return db.query.documentSignature.findFirst({
		where: { id: signatureId },
		with: {
			version: {
				columns: {
					number: true,
					hash: true,
					content: true,
					title: true,
					referencedVersionIds: true
				}
			},
			participant: {
				columns: { conferenceId: true, userId: true },
				with: {
					conference: { columns: { title: true, timezone: true } },
					delegationMember: { columns: { id: true } },
					singleParticipant: { columns: { id: true } },
					conferenceSupervisor: { columns: { plansOwnAttendenceAtConference: true } }
				}
			},
			signatureFile: { columns: { key: true } }
		}
	});
}

type SignatureForPdf = NonNullable<Awaited<ReturnType<typeof loadSignatureForPdf>>>;

/** The Typst source of a signature's PDF, with the drawn signature and the brand's files in `dir`. */
async function signatureSource({ signature, dir }: { signature: SignatureForPdf; dir: string }) {
	const references = await referencedVersions(signature.version.referencedVersionIds);
	const signatureImage = await writeSignatureImage({ signature, dir });
	const branding = await typstBrandingOf({ conferenceId: signature.participant.conferenceId, dir });
	return signedDocumentToTypst(
		signaturePdfInput({ signature, references, signatureImage, branding })
	);
}

async function referencedVersions(ids: string[]) {
	if (ids.length === 0) return [];
	return db.query.conferenceDocumentVersion.findMany({
		where: { id: { in: ids } },
		columns: { title: true, number: true, hash: true }
	});
}

/** Puts the drawn signature next to the source; answers its path, none for a typed signature. */
async function writeSignatureImage({
	signature,
	dir
}: {
	signature: SignatureForPdf;
	dir: string;
}) {
	const drawn = signature.signatureFile && (await readStoredFile(signature.signatureFile.key));
	if (!drawn) return undefined;
	await writeFile(join(dir, 'signature.svg'), drawn);
	return 'signature.svg';
}

/** Stores the PDF and links it to the signature, unless another server was faster. */
async function storeSignaturePdf({
	signature,
	pdf
}: {
	signature: SignatureForPdf;
	pdf: Uint8Array;
}) {
	const pdfFileId = await storeGeneratedFile({
		userId: signature.participant.userId,
		purpose: 'documents/signed',
		fileName: `${signature.version.title} - ${signature.signerName ?? 'signed'}.pdf`,
		mimeType: 'application/pdf',
		bytes: pdf
	});
	// another server may have rendered it meanwhile; its file stays, ours goes with the cleanup
	const [stored] = await db
		.update(schema.documentSignature)
		.set({ pdfFileId })
		.where(
			and(eq(schema.documentSignature.id, signature.id), isNull(schema.documentSignature.pdfFileId))
		)
		.returning({ pdfFileId: schema.documentSignature.pdfFileId });
	documentSignaturePubsub.updated(signature.id);
	return stored?.pdfFileId ?? pdfFileId;
}

/** Signed in the app over a minute ago and still without a PDF. */
async function signaturesWithoutPdf(limit = 25) {
	return db
		.select({
			id: schema.documentSignature.id,
			participantId: schema.documentSignature.participantId
		})
		.from(schema.documentSignature)
		.where(
			and(
				eq(schema.documentSignature.via, 'DIGITAL'),
				isNull(schema.documentSignature.pdfFileId),
				lt(schema.documentSignature.signedAt, new Date(Date.now() - 60_000))
			)
		)
		.limit(limit);
}
/**
 * Renders the PDFs a signing could not, then sends the confirmation with the PDFs to whoever now
 * has them all (`origin` for its link). Answers how many rendered and failed.
 */
export async function renderMissingSignaturePdfs({ origin }: { origin: string | undefined }) {
	const missing = await signaturesWithoutPdf();
	let failed = 0;
	const completed = new Set<string>();
	for (const { id, participantId } of missing) {
		if (await renderSignaturePdf(id)) completed.add(participantId);
		else failed++;
	}
	// the team's to-do counts the PDFs still missing
	if (completed.size > 0) documentSignaturePubsub.created();
	for (const participantId of completed) await sendConfirmationOnceDone({ participantId, origin });
	return { rendered: missing.length - failed, failed };
}
/**
 * Takes back the signatures and supersedes the guardian sheets standing for them (not the people's
 * other sheets: what their guardians signed for an unchanged document still holds), then announces
 * both.
 */
async function takeBackForChangedDetails(invalidated: string[]) {
	const supersededSheets = await db.transaction(async (tx) => {
		await tx
			.update(schema.documentSignature)
			.set({ invalidatedAt: new Date(), invalidatedReason: 'DETAILS_CHANGED' })
			.where(
				and(
					inArray(schema.documentSignature.id, invalidated),
					isNull(schema.documentSignature.invalidatedAt)
				)
			);
		return supersedeSheetsOf({ tx, signatureIds: invalidated });
	});
	documentSignaturePubsub.updated(invalidated);
	// the statuses hear lists only
	documentSignaturePubsub.created();
	if (supersededSheets.length > 0) guardianSheetPubsub.updated(supersededSheets);
}

/**
 * Takes back the valid signatures whose printed details or minor status no longer match the
 * person (a changed name, birthday, address, conference dates or age of majority), and the guardian
 * sheets standing for them. Of the given people, or of everyone in the given conference.
 */
async function invalidateChangedDetails(scope: { userId: string } | { conferenceId: string }) {
	const validDigital = { invalidatedAt: { isNull: true }, via: 'DIGITAL' } as const;
	const participants = await db.query.conferenceParticipant.findMany({
		where: {
			...scope,
			documentSignatures: validDigital
		},
		columns: PARTICIPANT_COLUMNS.columns,
		with: {
			...PARTICIPANT_COLUMNS.with,
			documentSignatures: {
				where: validDigital,
				columns: { id: true, detailsSnapshot: true },
				with: { version: { columns: { content: true } } }
			}
		}
	});
	const invalidated: string[] = [];
	for (const participant of participants) {
		const now = situationOf(participant).snapshot;
		const changed = participant.documentSignatures.filter(
			(signature) =>
				isSnapshot(signature.detailsSnapshot) &&
				detailsChanged({
					signedOn: signature.detailsSnapshot,
					now,
					printed: placeholdersOf(parseDocumentContent(signature.version.content))
				})
		);
		if (changed.length === 0) continue;
		invalidated.push(...changed.map((signature) => signature.id));
	}
	if (invalidated.length === 0) return 0;
	await takeBackForChangedDetails(invalidated);
	return invalidated.length;
}
/**
 * Runs `invalidateChangedDetails` without ever failing the write that triggered it. A changed
 * birthday, conference start or age of majority also changes who is a minor and which documents
 * ask whom, so the statuses hear of it (`created`, as they listen to lists only) either way.
 */
export async function recheckSignedDetails(scope: { userId: string } | { conferenceId: string }) {
	try {
		const count = await invalidateChangedDetails(scope);
		if (count > 0) logger.info('Signatures taken back after changed details', { ...scope, count });
	} catch (error) {
		logger.error('Checking signed documents against changed details failed', error);
	}
	documentSignaturePubsub.created();
}
/**
 * Records that a person signed the document's current version on paper, with the answers the
 * paper gives. The team enters it; no drawn signature, no PDF (the scan is the record).
 */
export async function recordPaperSignature({
	participantId,
	documentId,
	answers,
	signedAt,
	recordedById
}: {
	participantId: string;
	documentId: string;
	answers: Answers;
	signedAt: Date;
	recordedById: string;
}) {
	const participant = await loadParticipant(participantId);
	if (!participant) throw apiError({ code: 'NOT_FOUND', message: m.userNotInConference() });
	const situation = situationOf(participant);
	const document = await db.query.conferenceDocument.findFirst({
		where: { id: documentId, conferenceId: participant.conferenceId },
		columns: { kind: true, audience: true, conditionFacts: true, paperOnly: true },
		with: { currentVersion: { columns: { id: true, content: true } } }
	});
	const signable = signableOf({ unlocked: true, document, facts: situation.facts, byTeam: true });
	if ('refusal' in signable) throw RECORD_REFUSALS[signable.refusal]();
	const { version, facts } = signable;
	const checked = answersSchemaFor({
		content: parseDocumentContent(version.content),
		facts
	}).safeParse(answers);
	if (!checked.success)
		throw apiError({ code: 'INVALID_INPUT', message: m.documentAnswersIncomplete() });
	return insertSignature({
		participantId,
		documentId,
		versionId: version.id,
		via: 'PAPER',
		answers: checked.data,
		signedAt,
		detailsSnapshot: situation.snapshot,
		recordedById
	});
}
/** The team takes a signature back (`TEAM`), and the person's current guardian sheet with it. */
export async function invalidateSignatureByTeam(signatureId: string) {
	const result = await db.transaction(async (tx) => {
		const [row] = await tx
			.update(schema.documentSignature)
			.set({ invalidatedAt: new Date(), invalidatedReason: 'TEAM' })
			.where(
				and(
					eq(schema.documentSignature.id, signatureId),
					isNull(schema.documentSignature.invalidatedAt)
				)
			)
			.returning({
				id: schema.documentSignature.id,
				participantId: schema.documentSignature.participantId
			});
		if (!row) return undefined;
		const superseded = await supersedeSheetsOf({ tx, signatureIds: [row.id] });
		return { superseded, participantId: row.participantId };
	});
	if (!result) throw apiError({ code: 'CONFLICT', message: m.documentSignatureAlreadyInvalid() });
	documentSignaturePubsub.updated(signatureId);
	documentSignaturePubsub.created();
	if (result.superseded.length > 0) guardianSheetPubsub.updated(result.superseded);
	return signatureId;
}
async function clearDocumentReview({
	participantId,
	documentId
}: {
	participantId: string;
	documentId: string;
}) {
	const removed = await db
		.delete(schema.participantDocumentReview)
		.where(
			and(
				eq(schema.participantDocumentReview.participantId, participantId),
				eq(schema.participantDocumentReview.documentId, documentId)
			)
		)
		.returning({ id: schema.participantDocumentReview.id });
	if (removed.length > 0) participantDocumentReviewPubsub.removed();
	return undefined;
}

/** Marks a person's document as a problem, or clears the mark (`review: null`). */
export async function setDocumentReview({
	participantId,
	documentId,
	review,
	reviewedById
}: {
	participantId: string;
	documentId: string;
	review: 'PROBLEM' | null;
	reviewedById: string;
}) {
	if (!review) return clearDocumentReview({ participantId, documentId });
	const [row] = await db
		.insert(schema.participantDocumentReview)
		.values({ participantId, documentId, review, reviewedById })
		.onConflictDoUpdate({
			target: [
				schema.participantDocumentReview.participantId,
				schema.participantDocumentReview.documentId
			],
			set: {
				review,
				reviewedById,
				updatedAt: new Date()
			}
		})
		.returning({ id: schema.participantDocumentReview.id });
	participantDocumentReviewPubsub.updated(row.id);
	participantDocumentReviewPubsub.created();
	return row.id;
}
