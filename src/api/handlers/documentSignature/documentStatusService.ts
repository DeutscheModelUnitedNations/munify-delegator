import { db } from '#api/db/db';
import type { ParticipationKind } from '#lib/documents/conditions';
import { guardianPartComplete } from '#lib/documents/guardianSheet';
import { participationKindOf } from '#lib/documents/signature';
import {
	documentApplies,
	documentStatusOf,
	documentsStatusOf,
	type DocumentReview,
	type DocumentStatus
} from '#lib/documents/status';
import { ofAgeAtConference } from '#lib/helpers/ageChecker';

/**
 * Where people stand with a conference's documents (`docs/plans/digital-documents.md`), computed
 * from their signatures, saved answers, current guardian sheet and the team's reviews, for many
 * people at once: the user card, the participants table, `team_todo`, statistics and reminders.
 */

export type DocumentStatusEntry = {
	participantId: string;
	documentId: string;
	status: DocumentStatus;
};

type StatusDocument = {
	id: string;
	audience: readonly ParticipationKind[];
	conditionFacts: readonly string[] | null;
	needsGuardianSignature: boolean;
};

type StatusPerson = {
	participantId: string;
	participation: ParticipationKind | undefined;
	minor: boolean;
	signatures: readonly {
		documentId: string;
		invalidatedAt: Date | null;
		invalidatedReason: string | null;
	}[];
	progress: readonly { documentId: string }[];
	reviews: readonly { documentId: string; review: DocumentReview }[];
	/** The current guardian sheet: its documents and readings. */
	sheet:
		| {
				guardianCount: number;
				documentIds: readonly string[];
				readings: readonly {
					documentId: string;
					guardianIndex: number;
					signed: 'YES' | 'NO' | 'UNCLEAR';
				}[];
		  }
		| undefined;
};

/** Every document's status for one person. */
export function statusesOfPerson({
	person,
	documents
}: {
	person: StatusPerson;
	documents: readonly StatusDocument[];
}): DocumentStatusEntry[] {
	return documents.map((document) => {
		const signatures = person.signatures.filter(({ documentId }) => documentId === document.id);
		const guardianOwed = person.minor && document.needsGuardianSignature;
		const sheetCovers = person.sheet?.documentIds.includes(document.id) ?? false;
		const status = documentStatusOf({
			applies: documentApplies({
				kind: 'SIGNED',
				audience: document.audience,
				conditionFacts: document.conditionFacts,
				published: true,
				participation: person.participation,
				minor: person.minor
			}),
			review: person.reviews.find(({ documentId }) => documentId === document.id)?.review,
			signed: signatures.some(({ invalidatedAt }) => !invalidatedAt),
			// a reset of the person's own starts the document over: nothing to sign again
			invalidated: signatures.some(
				({ invalidatedAt, invalidatedReason }) => !!invalidatedAt && invalidatedReason !== 'RESET'
			),
			inProgress: person.progress.some(({ documentId }) => documentId === document.id),
			guardianOwed,
			guardianComplete:
				!!person.sheet &&
				sheetCovers &&
				guardianPartComplete({
					guardianCount: person.sheet.guardianCount,
					readings: person.sheet.readings.filter(({ documentId }) => documentId === document.id)
				})
		});
		return { participantId: person.participantId, documentId: document.id, status };
	});
}

/** The published documents people sign in a conference, in their order. */
export async function signedDocumentsOf(conferenceId: string) {
	const documents = await db.query.conferenceDocument.findMany({
		where: { conferenceId, kind: 'SIGNED', currentVersionId: { isNotNull: true } },
		columns: {
			id: true,
			title: true,
			audience: true,
			conditionFacts: true,
			needsGuardianSignature: true,
			sortOrder: true
		},
		orderBy: { sortOrder: 'asc' }
	});
	return documents;
}

/**
 * The status of every published document for the people of a conference (all of them, or those of
 * `participantIds`). Answers one entry per person and document.
 */
export async function documentStatusesOf({
	conferenceId,
	participantIds
}: {
	conferenceId: string;
	participantIds?: readonly string[];
}): Promise<DocumentStatusEntry[]> {
	const documents = await signedDocumentsOf(conferenceId);
	if (documents.length === 0) return [];
	const conference = await db.query.conference.findFirst({
		where: { id: conferenceId },
		columns: { startConference: true }
	});
	const participants = await db.query.conferenceParticipant.findMany({
		where: { conferenceId, ...(participantIds ? { id: { in: [...participantIds] } } : {}) },
		columns: { id: true },
		with: {
			user: { columns: { birthday: true } },
			delegationMember: { columns: { id: true } },
			singleParticipant: { columns: { id: true } },
			conferenceSupervisor: { columns: { plansOwnAttendenceAtConference: true } },
			documentSignatures: {
				columns: { documentId: true, invalidatedAt: true, invalidatedReason: true }
			},
			documentProgress: { columns: { documentId: true } },
			documentReviews: { columns: { documentId: true, review: true } },
			guardianSheets: {
				where: { supersededAt: { isNull: true } },
				columns: { guardianNames: true },
				with: {
					signatures: { with: { signature: { columns: { documentId: true } } } },
					readings: { columns: { documentId: true, guardianIndex: true, signed: true } }
				}
			}
		}
	});
	return participants.flatMap((participant) => {
		const [sheet] = participant.guardianSheets;
		return statusesOfPerson({
			documents,
			person: {
				participantId: participant.id,
				participation: participationKindOf(participant),
				minor:
					!!participant.user.birthday &&
					!!conference &&
					!ofAgeAtConference({
						startConference: conference.startConference,
						dateOfBirth: participant.user.birthday
					}),
				signatures: participant.documentSignatures,
				progress: participant.documentProgress,
				reviews: participant.documentReviews,
				sheet: sheet && {
					guardianCount: sheet.guardianNames.length,
					documentIds: sheet.signatures.map(({ signature }) => signature.documentId),
					readings: sheet.readings
				}
			}
		});
	});
}

/** One status per person for all their documents (`documentsStatusOf`), by participant id. */
export function summaryByParticipant(entries: readonly DocumentStatusEntry[]) {
	const byPerson = Map.groupBy(entries, ({ participantId }) => participantId);
	return new Map(
		[...byPerson].map(([participantId, own]) => [
			participantId,
			documentsStatusOf(own.map(({ status }) => status))
		])
	);
}

/**
 * What waits for participant care in a conference's documents: current guardian sheets with a
 * signature a scan could not tell, people whose documents the team marked for review, and PDFs
 * that could not be made.
 */
export async function documentTodoOf(conferenceId: string) {
	const [sheets, reviews, failedPdfs] = await Promise.all([
		db.query.guardianSheet.findMany({
			where: {
				supersededAt: { isNull: true },
				participant: { conferenceId },
				readings: { signed: 'UNCLEAR' }
			},
			columns: { id: true }
		}),
		db.query.participantDocumentReview.findMany({
			where: { review: 'NEEDS_HUMAN_REVIEW', participant: { conferenceId } },
			columns: { participantId: true }
		}),
		// the sweep retries every few minutes: what is still missing after an hour needs a look
		db.query.documentSignature.findMany({
			where: {
				via: 'DIGITAL',
				pdfFileId: { isNull: true },
				signedAt: { lt: new Date(Date.now() - 60 * 60_000) },
				participant: { conferenceId }
			},
			columns: { id: true }
		})
	]);
	return {
		unclearGuardianSheets: sheets.length,
		documentsInReview: new Set(reviews.map(({ participantId }) => participantId)).size,
		failedDocumentPdfs: failedPdfs.length
	};
}
