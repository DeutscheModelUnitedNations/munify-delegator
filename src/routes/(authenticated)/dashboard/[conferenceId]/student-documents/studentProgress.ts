import { sortByNames } from '#lib/helpers/formatNames';
import { postalShipmentOf, type PostalShipment } from '#lib/helpers/postalShipment';
import { documentsStatusOf, owesSignature, type DocumentStatus } from '#lib/documents/status';

/**
 * A supervisor's students and how far each is with their application documents: one status per
 * document, where their guardian sheet is and where its post is. The supervisor prints the sheets of
 * those who reached it, and says which went off together in one envelope.
 */

/** Who did something: the supervisor looking, the student themselves, or somebody else. */
export type Actor = 'YOU' | 'STUDENT' | 'OTHER';

/**
 * Where a student's guardian sheet is: not needed (of age, or nothing asks the guardians), their own
 * signatures still missing, signed but no guardians named yet (the student does that), ready to
 * print, printed by somebody, or every guardian's signature read.
 */
export type SheetProgress =
	| { state: 'NOT_NEEDED' }
	| { state: 'SIGN_FIRST' }
	| { state: 'NAMES_MISSING' }
	| { state: 'READY'; sheetId: string }
	| { state: 'DOWNLOADED'; sheetId: string; downloadedAt: Date; by: Actor }
	| { state: 'DONE' };

export interface StudentProgressRow {
	participantId: string;
	givenName: string | null;
	familyName: string | null;
	/** Their role (nation, non-state actor, custom role), if they got one. */
	role: string | undefined;
	/** Every listed document's status, by document id; documents not published for them are left out. */
	documents: ReadonlyMap<string, DocumentStatus>;
	/** One status for all of them (`documentsStatusOf`). */
	summary: DocumentStatus;
	sheet: SheetProgress;
	shipment: PostalShipment;
	sentAt: Date | null;
	sentBy: Actor | undefined;
	arrivedAt: Date | null;
}

/** A supervised person as the supervisor's query answers them. */
export interface SupervisedStudent {
	userId: string;
	givenName: string | null;
	familyName: string | null;
	role: string | undefined;
	participant: {
		id: string;
		postalSentAt: Date | null;
		postalSentById: string | null;
		postalArrivedAt: Date | null;
		guardianSheets: readonly {
			id: string;
			supersededAt: Date | null;
			downloadedAt: Date | null;
			downloadedById: string | null;
		}[];
	};
}

/** One document's status for one person, as `documentStatuses` answers it. */
export interface StatusEntry {
	participantId: string;
	documentId: string;
	status: DocumentStatus;
	guardiansSign: boolean;
}

const actorOf = ({
	userId,
	student,
	viewer
}: {
	userId: string | null;
	student: string;
	viewer: string;
}): Actor =>
	userId === viewer ? 'YOU' : userId === student || userId === null ? 'STUDENT' : 'OTHER';

/** The guardians' part has signed for themselves: what follows is the sheet's. */
const signedForSheet = (status: DocumentStatus) =>
	status === 'AWAITING_GUARDIAN' || status === 'COMPLETE';

export function sheetProgressOf({
	entries,
	sheet,
	student,
	viewer
}: {
	/** The person's statuses. */
	entries: readonly StatusEntry[];
	/** Their current sheet, if issued. */
	sheet: SupervisedStudent['participant']['guardianSheets'][number] | undefined;
	student: string;
	viewer: string;
}): SheetProgress {
	const guardians = entries.filter((entry) => entry.guardiansSign);
	if (guardians.length === 0) return { state: 'NOT_NEEDED' };
	if (guardians.every((entry) => entry.status === 'COMPLETE')) return { state: 'DONE' };
	if (sheet) {
		if (!sheet.downloadedAt) return { state: 'READY', sheetId: sheet.id };
		return {
			state: 'DOWNLOADED',
			sheetId: sheet.id,
			downloadedAt: sheet.downloadedAt,
			by: actorOf({ userId: sheet.downloadedById, student, viewer })
		};
	}
	return guardians.every((entry) => signedForSheet(entry.status))
		? { state: 'NAMES_MISSING' }
		: { state: 'SIGN_FIRST' };
}

/**
 * The supervisor's students (`viewer` is the supervisor), once each (a person may come in through
 * several of their supervisor registrations), by name.
 */
export function studentProgressRows({
	students,
	statuses,
	lostAfterDays,
	viewer,
	now = new Date()
}: {
	students: readonly SupervisedStudent[];
	statuses: readonly StatusEntry[];
	lostAfterDays: number;
	viewer: string;
	now?: Date;
}): StudentProgressRow[] {
	const byPerson = Map.groupBy(statuses, (entry) => entry.participantId);
	const rows = new Map<string, StudentProgressRow>();
	for (const student of students) {
		const { participant } = student;
		const entries = (byPerson.get(participant.id) ?? []).filter(
			(entry) => entry.status !== 'NOT_REQUIRED'
		);
		rows.set(participant.id, {
			participantId: participant.id,
			givenName: student.givenName,
			familyName: student.familyName,
			role: student.role,
			documents: new Map(entries.map((entry) => [entry.documentId, entry.status])),
			summary: documentsStatusOf(entries.map((entry) => entry.status)),
			sheet: sheetProgressOf({
				entries,
				sheet: participant.guardianSheets.find((sheet) => !sheet.supersededAt),
				student: student.userId,
				viewer
			}),
			shipment: postalShipmentOf({
				sentAt: participant.postalSentAt,
				arrivedAt: participant.postalArrivedAt,
				lostAfterDays,
				now
			}),
			sentAt: participant.postalSentAt,
			sentBy: participant.postalSentAt
				? actorOf({ userId: participant.postalSentById, student: student.userId, viewer })
				: undefined,
			arrivedAt: participant.postalArrivedAt
		});
	}
	return [...rows.values()].toSorted(sortByNames);
}

/** The documents any of the students signs, in the conference's order. */
export function documentColumns<D extends { id: string; sortOrder: number }>({
	documents,
	rows
}: {
	documents: readonly D[];
	rows: readonly StudentProgressRow[];
}) {
	return documents
		.filter((document) => rows.some((row) => row.documents.has(document.id)))
		.toSorted((a, b) => a.sortOrder - b.sortOrder);
}

/** The student's current sheet, while it can be printed. */
export const sheetIdOf = (row: StudentProgressRow) =>
	row.sheet.state === 'READY' || row.sheet.state === 'DOWNLOADED' ? row.sheet.sheetId : undefined;

/** Whose current sheet can be printed. */
export const printable = (row: StudentProgressRow) => sheetIdOf(row) !== undefined;

/** Whose sheet can still be said to be in the post: printable, nobody reported it, not arrived. */
export const sendable = (row: StudentProgressRow) => printable(row) && row.shipment === 'NOT_SENT';

/** Whether the report that it is in the post can be taken back: on its way, not arrived. */
export const undoable = (row: StudentProgressRow) =>
	row.shipment === 'IN_TRANSIT' || row.shipment === 'POSSIBLY_LOST';

/** Whether anything is still to do for the student, themselves, the guardians or the post. */
export const unfinished = (row: StudentProgressRow) =>
	row.summary !== 'COMPLETE' && row.summary !== 'NOT_REQUIRED';

/** What waits, counted, for the summary above the matrix. */
export function progressCounts(rows: readonly StudentProgressRow[]) {
	return {
		toSign: rows.filter((row) => owesSignature(row.summary)).length,
		problems: rows.filter((row) => row.summary === 'PROBLEM').length,
		namesMissing: rows.filter((row) => row.sheet.state === 'NAMES_MISSING').length,
		toPrint: rows.filter((row) => row.sheet.state === 'READY').length,
		toSend: rows.filter(sendable).length,
		done: rows.filter((row) => !unfinished(row)).length
	};
}
