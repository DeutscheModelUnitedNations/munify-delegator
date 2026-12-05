import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { and, eq, inArray, isNull } from 'drizzle-orm';
import { PDFDocument } from 'pdf-lib';
import { db, schema, type Transaction } from '#api/db/db';
import { guardianSheetPubsub, guardianSheetReadingPubsub } from '#api/pubsub';
import { apiError } from '#api/services/errors';
import { compileTypst } from '#api/services/typst';
import { typstBrandingOf } from '#api/services/typstBranding';
import { drawQr } from '#lib/api/pdfQr';
import { PARTICIPATION_KINDS } from '#lib/documents/conditions';
import {
	guardianReadingsOf,
	scanReadingsToWrite,
	SHEET_CODE,
	sheetAreas
} from '#lib/documents/guardianSheet';
import { drawGuardianSheetLines } from '#lib/documents/guardianSheetDraw';
import { guardianSheetToTypst } from '#lib/documents/guardianSheetTypst';
import { participationKindOf } from '#lib/documents/signature';
import { ofAgeAtConference } from '#lib/helpers/ageChecker';
import { POINTS_PER_MM } from '#lib/helpers/documentLayout';
import { fitQrSquare, minQrSide, qrMatrix } from '#lib/helpers/qrSize';
import { logger } from '#lib/logger';
import { m } from '#lib/paraglide/messages';
import { encodeAreas } from '#lib/paperScan/areas';
import type { FieldReading } from '#lib/paperScan/readPaper';
import { signedCodeLink } from '#lib/signedCode/signedCode';
import { signCode } from '../signedCode/signingKeys';
import { storeGeneratedFile } from '../storedFile/storedFileService';
import { guardianSheetInput } from './guardianSheetPdf';

/**
 * The guardian sheet (`docs/plans/digital-documents.md`, "Guardian sheet"): the one paper a minor's
 * guardians sign for every document that asks for them, issued once the child signed those, rendered
 * with Typst and read back off scans like the old application documents.
 */

/** The documents of a person's valid signatures that their guardians sign for. */
async function guardianSignatures(participantId: string) {
	const signatures = await db.query.documentSignature.findMany({
		where: {
			participantId,
			invalidatedAt: { isNull: true },
			document: { needsGuardianSignature: true }
		},
		columns: { id: true, documentId: true }
	});
	return signatures;
}

/** Whether the person is a minor at their conference (without a birthday nobody is). */
async function minorParticipant(participantId: string) {
	const participant = await db.query.conferenceParticipant.findFirst({
		where: { id: participantId },
		columns: { id: true, userId: true, conferenceId: true },
		with: {
			user: { columns: { birthday: true } },
			conference: { columns: { startConference: true } },
			delegationMember: { columns: { id: true } },
			singleParticipant: { columns: { id: true } },
			conferenceSupervisor: { columns: { plansOwnAttendenceAtConference: true } }
		}
	});
	if (!participant) throw apiError({ code: 'NOT_FOUND', message: m.userNotInConference() });
	const minor =
		!!participant.user.birthday &&
		!ofAgeAtConference({
			startConference: participant.conference.startConference,
			dateOfBirth: participant.user.birthday
		});
	return { participant, minor };
}

/**
 * The documents that wait for the person's signature before their guardians can sign: those asking
 * for guardians, applying to them and published, but not signed.
 */
async function unsignedGuardianDocuments({
	conferenceId,
	participation,
	signed
}: {
	conferenceId: string;
	participation: string | undefined;
	signed: ReadonlySet<string>;
}) {
	const documents = await db.query.conferenceDocument.findMany({
		where: {
			conferenceId,
			kind: 'SIGNED',
			needsGuardianSignature: true,
			currentVersionId: { isNotNull: true }
		},
		columns: { id: true, audience: true }
	});
	return documents.filter(
		(document) =>
			!signed.has(document.id) &&
			PARTICIPATION_KINDS.some(
				(kind) => kind === participation && document.audience.some((target) => target === kind)
			)
	);
}

/** Marks the current sheets standing for any of `signatureIds` as replaced; answers their ids. */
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
		.returning({ id: schema.guardianSheet.id });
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
 * Answers the new sheet's id; its PDF follows (`renderGuardianSheetPdf`).
 */
export async function issueGuardianSheet({
	participantId,
	guardianNames,
	origin
}: {
	participantId: string;
	guardianNames: readonly string[];
	origin: string;
}) {
	const { participant, minor } = await minorParticipant(participantId);
	const signatures = await guardianSignatures(participantId);
	const open = await unsignedGuardianDocuments({
		conferenceId: participant.conferenceId,
		participation: participationKindOf(participant),
		signed: new Set(signatures.map((signature) => signature.documentId))
	});
	assertSheetIssuable({ minor, open: open.length, signed: signatures.length });

	const { sheetId, superseded } = await db.transaction(async (tx) => {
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
		return { sheetId: sheet.id, superseded: replaced.map(({ id }) => id) };
	});
	if (superseded.length > 0) guardianSheetPubsub.updated(superseded);
	guardianSheetPubsub.created();
	await renderGuardianSheetPdf({ sheetId, origin });
	return sheetId;
}

/** Draws the lines, the marks and the page's code onto the sheet's last page, where the code says. */
async function drawReadableParts({
	pdf,
	code,
	guardianCount
}: {
	pdf: Uint8Array;
	code: string;
	guardianCount: number;
}) {
	const document = await PDFDocument.load(pdf);
	const page = document.getPage(document.getPageCount() - 1);
	const { width, height } = page.getSize();
	const y = (millimetres: number) => height - millimetres * POINTS_PER_MM;
	drawGuardianSheetLines({ page, guardianCount });
	const side = SHEET_CODE.side * POINTS_PER_MM;
	const square = fitQrSquare({
		square: { left: SHEET_CODE.x * POINTS_PER_MM, bottom: y(SHEET_CODE.y) - side, side },
		minSide: minQrSide({
			modules: qrMatrix({ text: code, withEmblem: false }).size,
			corporate: false
		}),
		page: { width, height }
	});
	await drawQr({
		pdf: document,
		page,
		text: code,
		box: { x: square.left, top: square.bottom + square.side, side: square.side },
		corporate: false
	});
	return document.save();
}

/** Stores the sheet's PDF and links it, unless another server was faster. */
async function storeSheetPdf({
	sheetId,
	userId,
	fileName,
	bytes
}: {
	sheetId: string;
	userId: string;
	fileName: string;
	bytes: Uint8Array;
}) {
	const pdfFileId = await storeGeneratedFile({
		userId,
		purpose: 'documents/guardianSheet',
		fileName,
		mimeType: 'application/pdf',
		bytes
	});
	const [stored] = await db
		.update(schema.guardianSheet)
		.set({ pdfFileId })
		.where(and(eq(schema.guardianSheet.id, sheetId), isNull(schema.guardianSheet.pdfFileId)))
		.returning({ pdfFileId: schema.guardianSheet.pdfFileId });
	guardianSheetPubsub.updated(sheetId);
	return stored?.pdfFileId ?? pdfFileId;
}

/** Renders a sheet's PDF with its code and stores it; answers the file id, or null if it failed. */
async function renderGuardianSheetPdf({ sheetId, origin }: { sheetId: string; origin: string }) {
	const sheet = await db.query.guardianSheet.findFirst({
		where: { id: sheetId },
		columns: { id: true, guardianNames: true, pdfFileId: true },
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
						columns: { answers: true, signedAt: true },
						with: {
							version: { columns: { number: true, hash: true, title: true, content: true } },
							document: { columns: { guardianText: true, sortOrder: true } }
						}
					}
				}
			}
		}
	});
	if (!sheet) return null;
	if (sheet.pdfFileId) return sheet.pdfFileId;
	const { participant } = sheet;
	const dir = await mkdtemp(join(tmpdir(), 'guardian-sheet-'));
	try {
		const branding = await typstBrandingOf({ conferenceId: participant.conferenceId, dir });
		const source = guardianSheetToTypst(guardianSheetInput({ sheet, branding }));
		const compiled = await compileTypst({ dir, source });
		const code = await signCode({
			kind: 'print',
			userId: participant.userId,
			conferenceId: participant.conferenceId,
			issuedAt: Math.floor(Date.now() / 1000),
			areas: encodeAreas(sheetAreas(sheet.guardianNames.length)),
			sheetId
		});
		const bytes = await drawReadableParts({
			pdf: new Uint8Array(compiled),
			code: signedCodeLink({ origin, code }),
			guardianCount: sheet.guardianNames.length
		});
		return await storeSheetPdf({
			sheetId,
			userId: participant.userId,
			fileName: `${m.guardianSheetTitle()} - ${participant.user.givenName} ${participant.user.familyName}.pdf`,
			bytes
		});
	} catch (error) {
		logger.error('Rendering a guardian sheet failed', { sheetId, error: String(error) });
		return null;
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
}

/**
 * Takes in what a scan read of a sheet's page: per document on the sheet and guardian, whether they
 * signed and wrote place and date. A person's word (`MANUAL`) stays, and a signature read before is
 * not taken back by a worse scan. A sheet replaced since completes nothing (answers `superseded`).
 */
export async function applyGuardianSheetReadings({
	participantId,
	sheetId,
	readings,
	scanId
}: {
	participantId: string;
	sheetId: string;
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
	const lines = guardianReadingsOf({ readings, count: sheet.guardianNames.length });
	const table = schema.guardianSheetReading;
	const written = await db.transaction(async (tx) => {
		const known = await tx.query.guardianSheetReading.findMany({
			where: { sheetId },
			columns: { id: true, documentId: true, guardianIndex: true, signed: true, source: true }
		});
		const ids: string[] = [];
		const toWrite = scanReadingsToWrite({
			documentIds: sheet.signatures.map(({ signature }) => signature.documentId),
			lines,
			known
		});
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
