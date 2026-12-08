import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema, type Transaction } from '#api/db/db';
import { conferenceParticipantPubsub, postalScanPubsub, storedFilePubsub } from '#api/pubsub';
import { notePostalArrival } from '#api/handlers/conferenceParticipant/conferenceParticipantService';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';
import { PAPER_FIELDS, type PaperField } from '#lib/paperScan/fields';
import { judgeRescan, type KeptOutcome, type StoredReadings } from '#lib/paperScan/intake/rescan';
import { pageKeyOf } from '#lib/paperScan/intake/scanFile';
import { fieldsOfCode } from '#lib/paperScan/readScan';
import type { FieldReading, FieldState } from '#lib/paperScan/readPaper';
import { verifyCode } from '#api/handlers/signedCode/signedCodeService';

/** More than every line of a sheet, each read on a few copies. */
const MAX_READINGS = 500;

/** The lines read off a page, as a client sends them. */
const paperReadingsSchema = z
	.array(
		z.object({
			field: z.enum(Object.keys(PAPER_FIELDS), { error: () => m.paperFieldUnknown() }),
			state: z.enum(['yes', 'no', 'unclear'])
		})
	)
	.max(MAX_READINGS);

const isPaperField = (field: string): field is PaperField => Object.hasOwn(PAPER_FIELDS, field);

/** The readings of fields this version knows, typed as such. */
export const knownReadings = (
	readings: readonly { field: string; state: FieldState }[]
): FieldReading[] =>
	readings.flatMap(({ field, state }) => (isPaperField(field) ? [{ field, state }] : []));

/** Where a person in the app may say a scan came from; scanners deliver by themselves. */
const APP_SOURCES: readonly string[] = ['UPLOAD', 'FOLDER', 'CAMERA'];

/** The arguments of `importPostalScan`. */
export const importArgsSchema = z.looseObject({
	code: z.string().max(4000).nullish(),
	contentKey: z.string().regex(/^[0-9a-f]{64}:\d{1,4}$/),
	source: z.string().refine((source) => APP_SOURCES.includes(source), {
		error: () => m.postalScanSourceInvalid()
	}),
	readings: paperReadingsSchema.nullish()
});

type ScanSource = (typeof schema.postalScan.$inferInsert)['source'];

/**
 * A page as its printed code says it is: of a guardian sheet, the sheet and the document signed on
 * the page, which its code names.
 */
export type PrintedScanPage = { pageKey: string; fields: PaperField[] } & (
	{ sheetId: string; documentId: string } | { sheetId?: undefined; documentId?: undefined }
);

/**
 * What page of whose documents a code is printed on, checked here, whatever the client made of it:
 * INVALID_INPUT unless it is a code of the user's documents in the conference. Without a code the
 * page is only the one of its file.
 */
export async function printedPage({
	code,
	contentKey,
	conferenceId,
	userId
}: {
	code?: string | null;
	contentKey: string;
	conferenceId: string;
	userId: string;
}): Promise<PrintedScanPage> {
	if (!code)
		return { pageKey: await pageKeyOf({ code: null, fields: [], contentKey }), fields: [] };
	const checked = await verifyCode({ text: code });
	if (
		!checked.valid ||
		checked.claims.kind !== 'print' ||
		checked.claims.conferenceId !== conferenceId ||
		checked.claims.userId !== userId
	) {
		throw apiError({ code: 'INVALID_INPUT', message: m.postalScanWrongCode() });
	}
	const fields = fieldsOfCode(checked.code);
	const pageKey = await pageKeyOf({ code: checked.code, fields, contentKey });
	const { sheetId, documentId } = checked.claims;
	return sheetId === undefined ? { pageKey, fields } : { pageKey, fields, sheetId, documentId };
}

/** The scan of a page a person has already, if any. */
export async function findPostalScan({
	conferenceParticipantId,
	pageKey,
	tx = db
}: {
	conferenceParticipantId: string;
	pageKey: string;
	tx?: Transaction | typeof db;
}) {
	return tx.query.postalScan.findFirst({
		where: { conferenceParticipantId, pageKey },
		columns: { id: true, readings: true }
	});
}

/** Takes the file from whoever uploaded it: who may read it follows the scan alone from then on. */
async function disownFile({ tx, fileId }: { tx: Transaction; fileId: string }) {
	await tx
		.update(schema.storedFile)
		.set({ uploadedById: null })
		.where(eq(schema.storedFile.id, fileId));
}

/** Whether a page is of the person's current guardian sheet; a page naming no sheet always is. */
async function ofCurrentSheet({
	tx,
	participantId,
	sheetId
}: {
	tx: Transaction;
	participantId: string;
	sheetId: string | undefined;
}) {
	if (!sheetId) return true;
	const sheet = await tx.query.guardianSheet.findFirst({
		where: { id: sheetId, participantId, supersededAt: { isNull: true } },
		columns: { id: true }
	});
	return !!sheet;
}

/**
 * Keeps a stored file as the scan of a person's page, unless they have one that says as much
 * (`judgeRescan`); one that says less is replaced. Two deliveries of a page at once are told apart
 * under a lock on the person. A new page notes that the documents arrived, unless it is of a
 * guardian sheet replaced since. A file that was not kept goes with the next `file-cleanup`, and
 * nobody reads it until then.
 */
export async function keepPostalScan({
	conferenceParticipantId,
	fileId,
	source,
	page: { pageKey, fields, sheetId },
	readings,
	uploadedById
}: {
	conferenceParticipantId: string;
	fileId: string;
	source: ScanSource;
	page: PrintedScanPage;
	readings: StoredReadings;
	uploadedById: string | null;
}): Promise<KeptOutcome> {
	const table = schema.postalScan;
	const kept = await db.transaction(async (tx) => {
		await tx
			.select({ id: schema.conferenceParticipant.id })
			.from(schema.conferenceParticipant)
			.where(eq(schema.conferenceParticipant.id, conferenceParticipantId))
			.for('update');
		const known = await findPostalScan({ conferenceParticipantId, pageKey, tx });
		const outcome = judgeRescan({ known, readings });
		await disownFile({ tx, fileId });
		const scan = { fileId, source, readings, uploadedById };
		if (outcome === 'stored') {
			await tx.insert(table).values({ ...scan, conferenceParticipantId, pageKey, fields });
			// a replaced guardian sheet's page arrived too late: the current one is still on its way
			if (await ofCurrentSheet({ tx, participantId: conferenceParticipantId, sheetId }))
				await notePostalArrival({ tx, participantId: conferenceParticipantId });
		}
		if (outcome === 'replaced' && known) {
			await tx
				.update(table)
				.set(scan)
				.where(and(eq(table.id, known.id), eq(table.pageKey, pageKey)));
		}
		return { outcome, replacedId: outcome === 'replaced' ? known?.id : undefined };
	});
	storedFilePubsub.updated(fileId);
	if (kept.outcome === 'stored') {
		postalScanPubsub.created();
		conferenceParticipantPubsub.updated(conferenceParticipantId);
	}
	if (kept.replacedId) postalScanPubsub.updated(kept.replacedId);
	return kept.outcome;
}

/**
 * Deletes a scan; what was read off it for a guardian sheet stays. Its file follows with the next
 * `file-cleanup`.
 */
export async function deletePostalScan(id: string) {
	await db.delete(schema.postalScan).where(eq(schema.postalScan.id, id));
	postalScanPubsub.removed();
}
