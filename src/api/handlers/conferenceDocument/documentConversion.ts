import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { db, schema, type Transaction } from '#api/db/db';
import { DOCUMENT_TEMPLATES } from '#api/db/seed-data/documentTemplates';
import {
	conferencePubsub,
	documentSignaturePubsub,
	guardianSheetPubsub,
	participantDocumentReviewPubsub
} from '#api/pubsub';
import { agreedFromSummary, migratedAnswers } from '#lib/documents/conversion';
import type { DocumentFacts } from '#lib/documents/conditions';
import { MEDIA_FORMS, MEDIA_PURPOSES, type FieldMeaning } from '#lib/documents/meanings';
import { participationKindOf } from '#lib/documents/signature';
import { documentApplies } from '#lib/documents/status';
import { meaningsOf, parseDocumentContent } from '#lib/documents/schema';
import { ofAgeAtConference } from '#lib/helpers/ageChecker';
import { logger } from '#lib/logger';
import { copyDocumentTemplates, publishConferenceDocument } from './conferenceDocumentService';

/**
 * Turns a conference's paper registration into application documents
 * (`docs/plans/digital-documents.md`, "Conversion at release"), once (`documentsConvertedAt`):
 * the global templates copied and published, then per person a `MIGRATED` signature for each
 * document whose paper part is `DONE` (answers from `agreementDetail`, or the media summary), a
 * minor's guardian consent as a completed sheet, and `PROBLEM`s as the team's review.
 * Conferences created since start converted. Run when the server starts (`conversionOnStart.ts`); safe to repeat.
 */

const MEDIA: ReadonlySet<FieldMeaning> = new Set([...MEDIA_FORMS, ...MEDIA_PURPOSES]);

/** Which paper status a document stands for, by the meanings it carries. */
function paperPartOf(meanings: readonly FieldMeaning[]) {
	if (meanings.includes('termsAccepted')) return 'termsAndConditions' as const;
	if (meanings.some((meaning) => MEDIA.has(meaning))) return 'mediaConsent' as const;
	return undefined;
}

async function ensureGlobalTemplates() {
	await db
		.insert(schema.documentTemplate)
		.values([...DOCUMENT_TEMPLATES])
		.onConflictDoNothing();
}

/** Copies and publishes the templates where the conference has no documents yet. */
async function publishTemplates(conferenceId: string) {
	const copied = await db.transaction(async (tx) => {
		await tx.execute(sql`select 1 from conference where id = ${conferenceId} for update`);
		const existing = await tx.$count(
			schema.conferenceDocument,
			eq(schema.conferenceDocument.conferenceId, conferenceId)
		);
		return existing > 0 ? [] : copyDocumentTemplates({ tx, conferenceId });
	});
	const unpublished = await db.query.conferenceDocument.findMany({
		where: { conferenceId, currentVersionId: { isNull: true }, templateId: { isNotNull: true } },
		columns: { id: true, kind: true }
	});
	// links pin published references, so those go first
	const ordered = [
		...unpublished.filter((document) => document.kind === 'REFERENCE'),
		...unpublished.filter((document) => document.kind === 'SIGNED')
	];
	for (const document of ordered)
		await publishConferenceDocument({ id: document.id, requiresResign: false, editorId: null });
	return copied.length;
}

/**
 * The conference's people with what their paper said: the statuses (`legacyPostalStatus`, all
 * pending without a row) and the details read off it.
 */
async function loadParticipants(conferenceId: string) {
	const inConference = (column: AnyPgColumn) =>
		inArray(
			column,
			db
				.select({ id: schema.conferenceParticipant.id })
				.from(schema.conferenceParticipant)
				.where(eq(schema.conferenceParticipant.conferenceId, conferenceId))
		);
	const [participants, statuses, details] = await Promise.all([
		loadPeople(conferenceId),
		db
			.select()
			.from(schema.legacyPostalStatus)
			.where(inConference(schema.legacyPostalStatus.conferenceParticipantId)),
		db
			.select({
				conferenceParticipantId: schema.agreementDetail.conferenceParticipantId,
				field: schema.agreementDetail.field,
				state: schema.agreementDetail.state
			})
			.from(schema.agreementDetail)
			.where(inConference(schema.agreementDetail.conferenceParticipantId))
	]);
	return withPaperRecords({ participants, statuses, details });
}

type PaperStatus = (typeof schema.legacyPostalStatus.$inferSelect)['termsAndConditions'];

/** Each person with their old statuses (all pending without a row) and the details read off their paper. */
export function withPaperRecords<
	P extends { id: string },
	D extends { conferenceParticipantId: string }
>({
	participants,
	statuses,
	details
}: {
	participants: readonly P[];
	statuses: readonly {
		conferenceParticipantId: string;
		termsAndConditions: PaperStatus;
		mediaConsent: PaperStatus;
		guardianConsent: PaperStatus;
	}[];
	details: readonly D[];
}) {
	const statusOf = new Map(statuses.map((row) => [row.conferenceParticipantId, row]));
	const detailsOf = Map.groupBy(details, (row) => row.conferenceParticipantId);
	return participants.map((participant) => {
		const status = statusOf.get(participant.id);
		return {
			...participant,
			termsAndConditions: status?.termsAndConditions ?? 'PENDING',
			mediaConsent: status?.mediaConsent ?? 'PENDING',
			guardianConsent: status?.guardianConsent ?? 'PENDING',
			agreementDetails: detailsOf.get(participant.id) ?? []
		};
	});
}

function loadPeople(conferenceId: string) {
	return db.query.conferenceParticipant.findMany({
		where: { conferenceId },
		columns: {
			id: true,
			mediaConsentStatus: true,
			postalArrivedAt: true,
			updatedAt: true
		},
		with: {
			user: { columns: { birthday: true } },
			delegationMember: { columns: { id: true } },
			singleParticipant: { columns: { id: true } },
			conferenceSupervisor: { columns: { plansOwnAttendenceAtConference: true } },
			postalScans: { columns: { id: true } },
			documentSignatures: { columns: { documentId: true } }
		}
	});
}

type Participant = Awaited<ReturnType<typeof loadParticipants>>[number];
type Document = {
	id: string;
	versionId: string;
	content: ReturnType<typeof parseDocumentContent>;
	audience: readonly ('DELEGATE' | 'SINGLE' | 'SUPERVISOR')[];
	needsGuardianSignature: boolean;
	part: 'termsAndConditions' | 'mediaConsent';
};

/** What a person's paper said of a meaning: the detail read off it, else the summary. */
function agreedOf(participant: Participant) {
	const details = new Map(participant.agreementDetails.map((d) => [d.field, d.state]));
	return (meaning: FieldMeaning) => {
		const state = details.get(meaning);
		if (state) return state === 'yes';
		if (meaning === 'termsAccepted') return true;
		return agreedFromSummary(participant.mediaConsentStatus);
	};
}

/** The rows one person's conversion writes. */
export function conversionOf({
	participant,
	documents,
	startConference
}: {
	participant: Participant;
	documents: readonly Document[];
	startConference: Date;
}) {
	const participation = participationKindOf(participant);
	const minor =
		!!participant.user.birthday &&
		!ofAgeAtConference({ startConference, dateOfBirth: participant.user.birthday });
	const facts: DocumentFacts | undefined = participation ? { minor, participation } : undefined;
	const already = new Set(participant.documentSignatures.map((s) => s.documentId));
	const applying = documents.filter((document) =>
		documentApplies({
			kind: 'SIGNED',
			audience: document.audience,
			published: true,
			participation
		})
	);
	const signatures = facts
		? applying
				.filter((document) => participant[document.part] === 'DONE' && !already.has(document.id))
				.map((document) => ({
					documentId: document.id,
					versionId: document.versionId,
					answers: migratedAnswers({
						content: document.content,
						facts,
						agreed: agreedOf(participant)
					}),
					needsGuardian: minor && document.needsGuardianSignature
				}))
		: [];
	const reviews = applying
		.filter((document) => participant[document.part] === 'PROBLEM')
		.map((document) => document.id);
	const guardianDone =
		participant.guardianConsent === 'DONE' && signatures.some((s) => s.needsGuardian);
	return { signatures, reviews, guardianDone, minor };
}

/** Converts one conference's people; answers whether it did (false: done before or by another run). */
async function convertParticipants(conferenceId: string) {
	const documents = await db.query.conferenceDocument.findMany({
		where: { conferenceId, kind: 'SIGNED', currentVersionId: { isNotNull: true } },
		columns: { id: true, audience: true, needsGuardianSignature: true },
		with: { currentVersion: { columns: { id: true, content: true } } }
	});
	const parsed = documents.flatMap((document): Document[] => {
		if (!document.currentVersion) return [];
		const content = parseDocumentContent(document.currentVersion.content);
		const part = paperPartOf(meaningsOf(content));
		return part
			? [
					{
						id: document.id,
						versionId: document.currentVersion.id,
						content,
						audience: document.audience,
						needsGuardianSignature: document.needsGuardianSignature,
						part
					}
				]
			: [];
	});
	const participants = await loadParticipants(conferenceId);

	return db.transaction(async (tx) => {
		const [conference] = await tx
			.select({
				convertedAt: schema.conference.documentsConvertedAt,
				startConference: schema.conference.startConference
			})
			.from(schema.conference)
			.where(eq(schema.conference.id, conferenceId))
			.for('update');
		if (!conference || conference.convertedAt) return false;
		let signatureCount = 0;
		for (const participant of participants) {
			const plan = conversionOf({
				participant,
				documents: parsed,
				startConference: conference.startConference
			});
			signatureCount += await writeConversion({ tx, participant, plan });
		}
		await tx
			.update(schema.conference)
			.set({ documentsConvertedAt: new Date() })
			.where(
				and(eq(schema.conference.id, conferenceId), isNull(schema.conference.documentsConvertedAt))
			);
		logger.info('Converted the paper registration into documents', {
			conferenceId,
			signatures: signatureCount
		});
		return true;
	});
}

type Plan = ReturnType<typeof conversionOf>;
type Inserted = { id: string; documentId: string };

/** Writes one person's converted signatures, reviews and guardian sheet; answers the signatures. */
async function writeConversion({
	tx,
	participant,
	plan
}: {
	tx: Transaction;
	participant: Participant;
	plan: Plan;
}) {
	const inserted = await insertSignatures({ tx, participant, plan });
	await linkScans({ tx, participant, inserted });
	await insertReviews({ tx, participantId: participant.id, reviews: plan.reviews });
	await insertGuardianSheet({
		tx,
		participantId: participant.id,
		signed: guardianSignedOf({ inserted, plan })
	});
	return inserted.length;
}

async function insertSignatures({
	tx,
	participant,
	plan
}: {
	tx: Transaction;
	participant: Participant;
	plan: Plan;
}): Promise<Inserted[]> {
	if (plan.signatures.length === 0) return [];
	const signedAt = participant.postalArrivedAt ?? participant.updatedAt;
	return tx
		.insert(schema.documentSignature)
		.values(
			plan.signatures.map((signature) => ({
				participantId: participant.id,
				documentId: signature.documentId,
				versionId: signature.versionId,
				via: 'MIGRATED' as const,
				answers: signature.answers,
				signedAt,
				detailsSnapshot: { placeholders: {}, minor: plan.minor }
			}))
		)
		.returning({
			id: schema.documentSignature.id,
			documentId: schema.documentSignature.documentId
		});
}

/** The scans stay the record of what was signed. */
async function linkScans({
	tx,
	participant,
	inserted
}: {
	tx: Transaction;
	participant: Participant;
	inserted: readonly Inserted[];
}) {
	const links = inserted.flatMap((signature) =>
		participant.postalScans.map((scan) => ({ signatureId: signature.id, scanId: scan.id }))
	);
	if (links.length > 0) await tx.insert(schema.documentSignatureScan).values(links);
}

async function insertReviews({
	tx,
	participantId,
	reviews
}: {
	tx: Transaction;
	participantId: string;
	reviews: readonly string[];
}) {
	if (reviews.length === 0) return;
	await tx
		.insert(schema.participantDocumentReview)
		.values(
			reviews.map((documentId) => ({ participantId, documentId, review: 'PROBLEM' as const }))
		)
		.onConflictDoNothing();
}

/** The converted signatures of documents the guardians had signed on paper too. */
export function guardianSignedOf({
	inserted,
	plan
}: {
	inserted: readonly Inserted[];
	plan: {
		guardianDone: boolean;
		signatures: readonly { documentId: string; needsGuardian: boolean }[];
	};
}) {
	if (!plan.guardianDone) return [];
	const needsGuardian = new Set(
		plan.signatures.filter((s) => s.needsGuardian).map((s) => s.documentId)
	);
	return inserted.filter((signature) => needsGuardian.has(signature.documentId));
}

/** Who signed for the guardians was never recorded: one line, settled by hand. */
async function insertGuardianSheet({
	tx,
	participantId,
	signed
}: {
	tx: Transaction;
	participantId: string;
	signed: readonly Inserted[];
}) {
	if (signed.length === 0) return;
	const [sheet] = await tx
		.insert(schema.guardianSheet)
		.values({ participantId, guardianNames: ['–'] })
		.returning({ id: schema.guardianSheet.id });
	await tx
		.insert(schema.guardianSheetSignature)
		.values(signed.map((signature) => ({ sheetId: sheet.id, signatureId: signature.id })));
	await tx.insert(schema.guardianSheetReading).values(
		signed.map((signature) => ({
			sheetId: sheet.id,
			documentId: signature.documentId,
			guardianIndex: 0,
			signed: 'YES' as const,
			placeDate: 'YES' as const,
			source: 'MANUAL' as const
		}))
	);
}

/** Converts every conference not converted yet; answers how many it converted. */
export async function convertAllConferences() {
	await ensureGlobalTemplates();
	const pending = await db.query.conference.findMany({
		where: { documentsConvertedAt: { isNull: true } },
		columns: { id: true }
	});
	let converted = 0;
	for (const { id } of pending) {
		await publishTemplates(id);
		if (await convertParticipants(id)) converted++;
	}
	if (converted > 0) {
		conferencePubsub.updated(pending.map(({ id }) => id));
		documentSignaturePubsub.created();
		guardianSheetPubsub.created();
		participantDocumentReviewPubsub.created();
	}
	return converted;
}
