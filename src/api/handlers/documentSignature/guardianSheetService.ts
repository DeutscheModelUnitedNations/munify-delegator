import { and, eq, inArray, isNotNull, isNull, notInArray, or } from 'drizzle-orm';
import { PDFDocument, type PDFPage } from 'pdf-lib';
import { db, schema, type Transaction } from '#api/db/db';
import {
	conferenceParticipantPubsub,
	documentProgressPubsub,
	documentSignaturePubsub,
	guardianSheetPubsub,
	guardianSheetReadingPubsub
} from '#api/pubsub';
import { apiError } from '#api/services/errors';
import { withPageNumbers } from '#api/services/pageNumbers';
import { compileAndQueryTypst, withTempDir } from '#api/services/typst';
import { typstBrandingOf } from '#api/services/typstBranding';
import { drawQr } from '#lib/api/pdfQr';
import type { ParticipationKind } from '#lib/documents/conditions';
import {
	guardianReadingsOf,
	scanReadingsToWrite,
	sheetAreas,
	sheetCodeSquare,
	signaturePlacementsOf,
	type SignaturePlacement
} from '#lib/documents/guardianSheet';
import { drawGuardianSheetLines } from '#lib/documents/guardianSheetDraw';
import { guardianSheetToTypst, SIGNATURE_LABEL } from '#lib/documents/guardianSheetTypst';
import { participationKindOf } from '#lib/documents/signature';
import { documentApplies } from '#lib/documents/status';
import { ofAgeAtConference } from '#lib/helpers/ageChecker';
import { POINTS_PER_MM } from '#lib/helpers/documentLayout';
import { fitQrSquare, minQrSide, qrMatrix } from '#lib/helpers/qrSize';
import { m } from '#lib/paraglide/messages';
import { encodeAreas } from '#lib/paperScan/areas';
import type { FieldReading } from '#lib/paperScan/readPaper';
import { signedCodeLink } from '#lib/signedCode/signedCode';
import { signCode } from '../signedCode/signingKeys';
import { guardianSheetInput } from './guardianSheetPdf';
import { referencedVersions } from './referencesPdf';
import { mergePdfs } from './signedDocumentsPdf';
import { fullName } from '#lib/helpers/fullName';

/**
 * The guardian sheet (`docs/plans/digital-documents.md`, "Guardian sheet"): the paper a minor's
 * guardians sign, each document that asks for them on its own signature page, issued once the child
 * signed those, rendered with Typst and read back off scans like the old application documents.
 */

/** The documents of a person's valid signatures that their guardians sign for. */
async function guardianSignatures({
	tx,
	participantId
}: {
	tx: Transaction | typeof db;
	participantId: string;
}) {
	const signatures = await tx.query.documentSignature.findMany({
		where: {
			participantId,
			invalidatedAt: { isNull: true },
			document: { needsGuardianSignature: true }
		},
		columns: { id: true, documentId: true }
	});
	return signatures;
}

/**
 * Whether the person is a minor at their conference: below its age of majority, or without a
 * birthday.
 */
async function minorParticipant(participantId: string) {
	const participant = await db.query.conferenceParticipant.findFirst({
		where: { id: participantId },
		columns: { id: true, userId: true, conferenceId: true },
		with: {
			user: { columns: { birthday: true } },
			conference: { columns: { startConference: true, ageOfMajority: true } },
			delegationMember: { columns: { id: true } },
			singleParticipant: { columns: { id: true } },
			conferenceSupervisor: { columns: { plansOwnAttendenceAtConference: true } }
		}
	});
	if (!participant) throw apiError({ code: 'NOT_FOUND', message: m.userNotInConference() });
	const minor = !ofAgeAtConference({
		startConference: participant.conference.startConference,
		dateOfBirth: participant.user.birthday,
		ageOfMajority: participant.conference.ageOfMajority
	});
	return { participant, minor };
}

/**
 * The documents that wait for the person's signature before their guardians can sign: those asking
 * for guardians, published and asking the person (`documentApplies`: their part, and whether the
 * text shows anything for them), but not signed. A paper-only one is the team's to record, so it
 * holds back nothing.
 */
async function unsignedGuardianDocuments({
	tx,
	conferenceId,
	participation,
	minor,
	signed
}: {
	tx: Transaction | typeof db;
	conferenceId: string;
	participation: ParticipationKind | undefined;
	minor: boolean;
	signed: ReadonlySet<string>;
}) {
	const documents = await tx.query.conferenceDocument.findMany({
		where: {
			conferenceId,
			kind: 'SIGNED',
			needsGuardianSignature: true,
			paperOnly: false,
			currentVersionId: { isNotNull: true }
		},
		columns: { id: true, kind: true, audience: true, conditionFacts: true }
	});
	return guardianDocumentsWaiting({ documents, participation, minor, signed });
}

/**
 * Of the published documents guardians sign, those that ask the person (their part, and whether
 * the text shows anything for them at their age) and that they have not signed: a document they
 * are never asked cannot hold their guardian sheet back.
 */
export function guardianDocumentsWaiting<
	D extends Pick<
		typeof schema.conferenceDocument.$inferSelect,
		'id' | 'kind' | 'audience' | 'conditionFacts'
	>
>({
	documents,
	participation,
	minor,
	signed
}: {
	documents: readonly D[];
	participation: ParticipationKind | undefined;
	minor: boolean;
	signed: ReadonlySet<string>;
}) {
	return documents.filter(
		(document) =>
			!signed.has(document.id) &&
			documentApplies({
				kind: document.kind,
				audience: document.audience,
				conditionFacts: document.conditionFacts,
				published: true,
				participation,
				minor
			})
	);
}

/**
 * Forgets that these people's guardian sheet was posted or arrived: once a sheet is replaced, the
 * new one is owed, and the old one's marks would hold back its reminders and its "posted" report.
 */
async function forgetShipments({
	tx,
	participantIds
}: {
	tx: Transaction;
	participantIds: readonly string[];
}) {
	if (participantIds.length === 0) return;
	const p = schema.conferenceParticipant;
	const cleared = await tx
		.update(p)
		.set({ postalSentAt: null, postalSentById: null, postalArrivedAt: null, updatedAt: new Date() })
		.where(
			and(
				inArray(p.id, [...participantIds]),
				or(isNotNull(p.postalSentAt), isNotNull(p.postalArrivedAt))
			)
		)
		.returning({ id: p.id });
	if (cleared.length > 0) conferenceParticipantPubsub.updated(cleared.map(({ id }) => id));
}

/**
 * Marks the current sheets standing for any of `signatureIds` as replaced, and forgets that they
 * were posted or arrived (`forgetShipments`); answers their ids.
 */
export async function supersedeSheetsOf({
	tx,
	signatureIds
}: {
	tx: Transaction;
	signatureIds: readonly string[];
}) {
	if (signatureIds.length === 0) return [];
	const covering = await tx
		.select({ sheetId: schema.guardianSheetSignature.sheetId })
		.from(schema.guardianSheetSignature)
		.where(inArray(schema.guardianSheetSignature.signatureId, [...signatureIds]));
	if (covering.length === 0) return [];
	const superseded = await tx
		.update(schema.guardianSheet)
		.set({ supersededAt: new Date() })
		.where(
			and(
				inArray(
					schema.guardianSheet.id,
					covering.map(({ sheetId }) => sheetId)
				),
				isNull(schema.guardianSheet.supersededAt)
			)
		)
		.returning({ id: schema.guardianSheet.id, participantId: schema.guardianSheet.participantId });
	await forgetShipments({
		tx,
		participantIds: [...new Set(superseded.map(({ participantId }) => participantId))]
	});
	return superseded.map(({ id }) => id);
}

/** A sheet is for minors (INVALID_INPUT) who signed every document asking for guardians (CONFLICT). */
export function assertSheetIssuable({
	minor,
	open,
	signed
}: {
	minor: boolean;
	open: number;
	signed: number;
}) {
	if (!minor) throw apiError({ code: 'INVALID_INPUT', message: m.guardianSheetNotNeeded() });
	if (open > 0 || signed === 0)
		throw apiError({ code: 'CONFLICT', message: m.guardianSheetSignFirst() });
}

/**
 * Issues the person's guardian sheet for `guardianNames` (one or two), replacing the current one:
 * only for a minor (INVALID_INPUT) who signed every document asking for guardians (CONFLICT).
 * Whether the old one was posted or arrived is forgotten: the new one is owed. Decided under a lock
 * on the person, so a reset at the same moment cannot leave the sheet standing for signatures it
 * took back. Answers the new sheet's id; its PDF is rendered on download (`renderGuardianSheetPdf`).
 */
export async function issueGuardianSheet({
	participantId,
	guardianNames
}: {
	participantId: string;
	guardianNames: readonly string[];
}) {
	const { participant, minor } = await minorParticipant(participantId);
	const { sheetId, superseded } = await db.transaction(async (tx) => {
		await lockParticipant({ tx, participantId });
		const signatures = await guardianSignatures({ tx, participantId });
		const open = await unsignedGuardianDocuments({
			tx,
			conferenceId: participant.conferenceId,
			participation: participationKindOf(participant),
			minor,
			signed: new Set(signatures.map((signature) => signature.documentId))
		});
		assertSheetIssuable({ minor, open: open.length, signed: signatures.length });
		const replaced = await tx
			.update(schema.guardianSheet)
			.set({ supersededAt: new Date() })
			.where(
				and(
					eq(schema.guardianSheet.participantId, participantId),
					isNull(schema.guardianSheet.supersededAt)
				)
			)
			.returning({ id: schema.guardianSheet.id });
		const [sheet] = await tx
			.insert(schema.guardianSheet)
			.values({ participantId, guardianNames: [...guardianNames] })
			.returning({ id: schema.guardianSheet.id });
		await tx
			.insert(schema.guardianSheetSignature)
			.values(signatures.map((signature) => ({ sheetId: sheet.id, signatureId: signature.id })));
		await forgetShipments({ tx, participantIds: [participantId] });
		return { sheetId: sheet.id, superseded: replaced.map(({ id }) => id) };
	});
	if (superseded.length > 0) guardianSheetPubsub.updated(superseded);
	guardianSheetPubsub.created();
	return sheetId;
}

/** Draws a code into `square` (millimetres) of `page`, grown where it needs more room. */
async function drawPageCode({
	pdf,
	page,
	code,
	square: at
}: {
	pdf: PDFDocument;
	page: PDFPage;
	code: string;
	square: ReturnType<typeof sheetCodeSquare>;
}) {
	const { width, height } = page.getSize();
	const side = at.side * POINTS_PER_MM;
	const square = fitQrSquare({
		square: { left: at.x * POINTS_PER_MM, bottom: height - at.y * POINTS_PER_MM - side, side },
		// as every printed page's code: never under 28 mm, nor under what its modules need
		minSide: Math.max(
			at.minSide * POINTS_PER_MM,
			minQrSide({ modules: qrMatrix({ text: code, withEmblem: false }).size, corporate: false })
		),
		page: { width, height }
	});
	await drawQr({
		pdf,
		page,
		text: code,
		box: { x: square.left, top: square.bottom + square.side, side: square.side },
		corporate: false
	});
}

/**
 * Draws what a scan is read by onto each page with a document's signature block, the pages that
 * are signed and sent: marks, the guardians' lines and the page's own code (`codeOf`).
 */
async function drawReadableParts({
	pdf,
	placements,
	guardianCount,
	codeOf
}: {
	pdf: Uint8Array;
	placements: readonly SignaturePlacement[];
	guardianCount: number;
	codeOf: (placement: SignaturePlacement) => Promise<string>;
}) {
	const document = await PDFDocument.load(pdf);
	for (const placement of placements) {
		const page = document.getPage(placement.page - 1);
		drawGuardianSheetLines({ page, guardianCount, top: placement.y });
		await drawPageCode({
			pdf: document,
			page,
			code: await codeOf(placement),
			square: sheetCodeSquare(placement.y)
		});
	}
	return withPageNumbers(await document.save());
}

/** The given pages (counted from 1) of `pdf`, once each and in order, keeping their numbers. */
async function pagesOf({ pdf, pages }: { pdf: Uint8Array; pages: readonly number[] }) {
	const source = await PDFDocument.load(pdf);
	const kept = await PDFDocument.create();
	const indices = [...new Set(pages)].toSorted((a, b) => a - b).map((page) => page - 1);
	for (const page of await kept.copyPages(source, indices)) kept.addPage(page);
	return kept.save();
}

/**
 * Renders a sheet's PDF, with fresh codes linking to `origin`: on every download, as the sheet is
 * only a print template (the scan is the record) and its content never changes. Each document's
 * signature page gets its own code, naming the sheet and the document. Answers the bytes and file
 * name, or null for no such sheet; a failed render throws.
 */
async function renderGuardianSheetPdf({
	sheetId,
	origin,
	signaturePagesOnly = false
}: {
	sheetId: string;
	origin: string;
	/** Only the pages that are signed and sent, as a supervisor prints them for many at once. */
	signaturePagesOnly?: boolean;
}) {
	const sheet = await db.query.guardianSheet.findFirst({
		where: { id: sheetId },
		columns: { id: true, guardianNames: true },
		with: {
			participant: {
				columns: { userId: true, conferenceId: true },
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
					conference: { columns: { title: true, timezone: true, startConference: true } },
					delegationMember: { columns: { id: true } },
					singleParticipant: { columns: { id: true } },
					conferenceSupervisor: { columns: { plansOwnAttendenceAtConference: true } }
				}
			},
			signatures: {
				with: {
					signature: {
						columns: { answers: true, detailsSnapshot: true, signedAt: true },
						with: {
							version: {
								columns: {
									number: true,
									hash: true,
									title: true,
									content: true,
									referencedVersionIds: true
								}
							},
							document: { columns: { id: true, sortOrder: true } }
						}
					}
				}
			}
		}
	});
	if (!sheet) return null;
	const { participant } = sheet;
	return withTempDir({
		prefix: 'guardian-sheet-',
		run: async (dir) => {
			const branding = await typstBrandingOf({ conferenceId: participant.conferenceId, dir });
			const input = guardianSheetInput({
				sheet,
				references: await referencedVersions(
					sheet.signatures.flatMap(({ signature }) => signature.version.referencedVersionIds)
				),
				branding
			});
			const { pdf, reported } = await compileAndQueryTypst({
				dir,
				source: guardianSheetToTypst(input),
				label: SIGNATURE_LABEL
			});
			const placements = signaturePlacementsOf({ reported, documentCount: input.documents.length });
			if (!placements) throw new Error('The guardian sheet placed its signature blocks wrongly');
			const guardianCount = sheet.guardianNames.length;
			const issuedAt = Math.floor(Date.now() / 1000);
			const bytes = await drawReadableParts({
				pdf: new Uint8Array(pdf),
				placements,
				guardianCount,
				codeOf: async (placement) =>
					signedCodeLink({
						origin,
						code: await signCode({
							kind: 'print',
							userId: participant.userId,
							conferenceId: participant.conferenceId,
							issuedAt,
							areas: encodeAreas(sheetAreas({ count: guardianCount, top: placement.y })),
							sheetId,
							documentId: input.documents[placement.document].documentId
						})
					})
			});
			return {
				bytes: signaturePagesOnly
					? await pagesOf({ pdf: bytes, pages: placements.map(({ page }) => page) })
					: bytes,
				fileName: `${m.guardianSheetTitle()} - ${fullName(participant.user)}.pdf`
			};
		}
	});
}

/**
 * Takes in what a scan read of a sheet's signature page: per guardian, whether they signed the
 * page's document (`documentId`) and wrote place and date. A person's word (`MANUAL`) stays, and a
 * signature read before is not taken back by a worse scan. A sheet replaced since completes nothing
 * (answers `superseded`); a document not on the sheet answers `unknown`.
 */
export async function applyGuardianSheetReadings({
	participantId,
	sheetId,
	documentId,
	readings,
	scanId
}: {
	participantId: string;
	sheetId: string;
	documentId: string;
	readings: readonly FieldReading[];
	scanId: string | null;
}): Promise<'applied' | 'superseded' | 'unknown'> {
	const sheet = await db.query.guardianSheet.findFirst({
		where: { id: sheetId, participantId },
		columns: { id: true, guardianNames: true, supersededAt: true },
		with: { signatures: { with: { signature: { columns: { documentId: true } } } } }
	});
	if (!sheet) return 'unknown';
	if (sheet.supersededAt) return 'superseded';
	if (!sheet.signatures.some(({ signature }) => signature.documentId === documentId))
		return 'unknown';
	const lines = guardianReadingsOf({ readings, count: sheet.guardianNames.length });
	const table = schema.guardianSheetReading;
	const written = await db.transaction(async (tx) => {
		const known = await tx.query.guardianSheetReading.findMany({
			where: { sheetId },
			columns: { id: true, documentId: true, guardianIndex: true, signed: true, source: true }
		});
		const ids: string[] = [];
		const toWrite = scanReadingsToWrite({ documentIds: [documentId], lines, known });
		for (const { documentId, guardianIndex, ...read } of toWrite) {
			const values = { ...read, source: 'SCAN' as const, scanId, readById: null };
			const [row] = await tx
				.insert(table)
				.values({ ...values, sheetId, documentId, guardianIndex })
				.onConflictDoUpdate({
					target: [table.sheetId, table.documentId, table.guardianIndex],
					set: { ...values, updatedAt: new Date() }
				})
				.returning({ id: table.id });
			ids.push(row.id);
		}
		return ids;
	});
	if (written.length > 0) {
		guardianSheetReadingPubsub.updated(written);
		// the statuses hear lists only
		guardianSheetReadingPubsub.created();
	}
	return 'applied';
}

/**
 * A person settles a guardian's lines for one document on a sheet (an unclear scan, a sheet seen in
 * person): their word stands over any scan.
 */
export async function setGuardianReading({
	sheetId,
	documentId,
	guardianIndex,
	signed,
	placeDate,
	readById
}: {
	sheetId: string;
	documentId: string;
	guardianIndex: number;
	signed: 'YES' | 'NO' | 'UNCLEAR';
	placeDate: 'YES' | 'NO' | 'UNCLEAR';
	readById: string;
}) {
	const sheet = await db.query.guardianSheet.findFirst({
		where: { id: sheetId },
		columns: { guardianNames: true },
		with: { signatures: { with: { signature: { columns: { documentId: true } } } } }
	});
	if (
		!sheet ||
		guardianIndex >= sheet.guardianNames.length ||
		!sheet.signatures.some(({ signature }) => signature.documentId === documentId)
	)
		throw apiError({ code: 'NOT_FOUND', message: m.updateNotFoundOrForbidden() });
	const table = schema.guardianSheetReading;
	const values = { signed, placeDate, source: 'MANUAL' as const, readById };
	const [row] = await db
		.insert(table)
		.values({ ...values, sheetId, documentId, guardianIndex })
		.onConflictDoUpdate({
			target: [table.sheetId, table.documentId, table.guardianIndex],
			set: { ...values, updatedAt: new Date() }
		})
		.returning({ id: table.id });
	guardianSheetReadingPubsub.updated(row.id);
	guardianSheetReadingPubsub.created();
	return row.id;
}

/**
 * Refuses (CONFLICT) to reset a person's documents once they downloaded a guardian sheet of theirs:
 * what it prints may be signed and on its way.
 */
export function assertDocumentsResettable({ downloaded }: { downloaded: boolean }) {
	if (downloaded) throw apiError({ code: 'CONFLICT', message: m.documentsResetFrozen() });
}

/**
 * Notes that the person or a supervisor of theirs (`userId`) downloaded the sheet, before it is
 * rendered: the person's answers are fixed from then on (`resetOwnDocuments`). Only the first
 * download counts.
 */
async function recordSheetDownload({ sheetId, userId }: { sheetId: string; userId: string }) {
	const recorded = await db.transaction(async (tx) => {
		const [sheet] = await tx
			.select({ participantId: schema.guardianSheet.participantId })
			.from(schema.guardianSheet)
			.where(eq(schema.guardianSheet.id, sheetId));
		if (!sheet) return [];
		// against a reset at the same moment, which takes the same lock
		await lockParticipant({ tx, participantId: sheet.participantId });
		return tx
			.update(schema.guardianSheet)
			.set({ downloadedAt: new Date(), downloadedById: userId })
			.where(and(eq(schema.guardianSheet.id, sheetId), isNull(schema.guardianSheet.downloadedAt)))
			.returning({ id: schema.guardianSheet.id });
	});
	if (recorded.length > 0) guardianSheetPubsub.updated(recorded.map(({ id }) => id));
}

/**
 * A sheet's PDF for a download by `userId`: a download by the person or a supervisor
 * (`downloader`, see `assertCanDownloadGuardianSheet`) is recorded first, which fixes the person's
 * answers. Null for no such sheet.
 */
export async function downloadGuardianSheetPdf({
	sheetId,
	userId,
	downloader,
	origin,
	signaturePagesOnly = false
}: {
	sheetId: string;
	userId: string;
	downloader: 'OWN' | 'SUPERVISOR' | 'TEAM';
	origin: string;
	signaturePagesOnly?: boolean;
}) {
	if (downloader !== 'TEAM') await recordSheetDownload({ sheetId, userId });
	return renderGuardianSheetPdf({ sheetId, origin, signaturePagesOnly });
}

/**
 * Several sheets as one PDF for a download by `userId` (`downloadGuardianSheetPdf` each, one after
 * the other), each keeping its own page numbers. Null when a sheet is gone.
 */
export async function downloadGuardianSheetsPdf({
	sheets,
	userId,
	origin,
	signaturePagesOnly
}: {
	sheets: readonly { sheetId: string; downloader: 'OWN' | 'SUPERVISOR' | 'TEAM' }[];
	userId: string;
	origin: string;
	signaturePagesOnly: boolean;
}) {
	const files: Uint8Array[] = [];
	for (const { sheetId, downloader } of sheets) {
		const pdf = await downloadGuardianSheetPdf({
			sheetId,
			userId,
			downloader,
			origin,
			signaturePagesOnly
		});
		if (!pdf) return null;
		files.push(pdf.bytes);
	}
	return {
		bytes: await mergePdfs(files),
		fileName: `${m.guardianSheetsFileName({ count: files.length })}.pdf`
	};
}

async function lockParticipant({ tx, participantId }: { tx: Transaction; participantId: string }) {
	await tx
		.select({ id: schema.conferenceParticipant.id })
		.from(schema.conferenceParticipant)
		.where(eq(schema.conferenceParticipant.id, participantId))
		.for('update');
}

/**
 * Starts a person's documents over, at their wish, while no guardian sheet of theirs was downloaded
 * by them (CONFLICT otherwise): their valid signatures of the app are taken back (`RESET`, kept as
 * a record), their saved answers deleted, the sheets standing for those signatures replaced, and
 * the steps before the documents asked again. What the team recorded stays: signatures on paper,
 * and the saved answers of a paper-only document.
 */
export async function resetOwnDocuments({
	participantId,
	userId
}: {
	participantId: string;
	userId: string;
}) {
	const now = new Date();
	const changed = await db.transaction(async (tx) => {
		await lockParticipant({ tx, participantId });
		const downloaded = await tx.query.guardianSheet.findFirst({
			where: { participantId, downloadedAt: { isNotNull: true } },
			columns: { id: true }
		});
		assertDocumentsResettable({ downloaded: !!downloaded });
		const signatures = await tx
			.update(schema.documentSignature)
			.set({ invalidatedAt: now, invalidatedReason: 'RESET', invalidatedById: userId })
			.where(
				and(
					eq(schema.documentSignature.participantId, participantId),
					eq(schema.documentSignature.via, 'DIGITAL'),
					isNull(schema.documentSignature.invalidatedAt)
				)
			)
			.returning({ id: schema.documentSignature.id });
		const paperOnly = tx
			.select({ id: schema.conferenceDocument.id })
			.from(schema.conferenceDocument)
			.where(eq(schema.conferenceDocument.paperOnly, true));
		const progress = await tx
			.delete(schema.documentProgress)
			.where(
				and(
					eq(schema.documentProgress.participantId, participantId),
					notInArray(schema.documentProgress.documentId, paperOnly)
				)
			)
			.returning({ id: schema.documentProgress.id });
		const sheets = await supersedeSheetsOf({
			tx,
			signatureIds: signatures.map(({ id }) => id)
		});
		await tx
			.update(schema.conferenceParticipant)
			.set({
				postalInfoRead: false,
				postalConfirmedDetails: null,
				postalConfirmedOfAge: null,
				postalSentAt: null,
				postalSentById: null,
				postalArrivedAt: null,
				updatedAt: now
			})
			.where(eq(schema.conferenceParticipant.id, participantId));
		return { signatures, progress, sheets };
	});
	if (changed.signatures.length > 0) {
		documentSignaturePubsub.updated(changed.signatures.map(({ id }) => id));
		// the statuses hear lists only
		documentSignaturePubsub.created();
	}
	if (changed.progress.length > 0) documentProgressPubsub.removed();
	if (changed.sheets.length > 0) guardianSheetPubsub.updated(changed.sheets);
	conferenceParticipantPubsub.updated(participantId);
}
