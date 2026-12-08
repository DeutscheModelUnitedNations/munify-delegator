import { db, schema } from '#api/db/db';
import { sql } from 'drizzle-orm';
import { whereRows } from '#api/db/whereRows';
import { m } from '#lib/paraglide/messages';
import { apiError, isUniqueViolationOn } from '#api/services/errors';
import { assertFirstEntryExists } from '@m1212e/rumble';
import {
	attendanceEntryPubsub,
	attendanceSessionPubsub,
	conferenceParticipantPubsub
} from '#api/pubsub';
import { ensureConferenceParticipant } from '#api/handlers/conferenceParticipant/conferenceParticipantService';
import { checkPassedForScan, findSession } from '#api/handlers/scanLookup/scanLookupService';
import { documentsOpen } from '#api/handlers/scanLookup/scanCheck';
import { birthdayBoundsForAge } from '#lib/helpers/ageChecker';
import {
	documentStatusesOf,
	summaryByParticipant
} from '#api/handlers/documentSignature/documentStatusService';

/**
 * The entry that already logged the person in the session. Several devices may work in one
 * session, so the session itself says who was scanned.
 */
async function scanInSession({ sessionId, statusId }: { sessionId: string; statusId: string }) {
	return db.query.attendanceEntry.findFirst({
		where: { sessionId, conferenceParticipantId: statusId },
		columns: { id: true }
	});
}

const sessionNameTaken = () => apiError({ code: 'CONFLICT', message: m.sessionNameTaken() });

/** Turns the unique index refusing a name another session of the conference has (ignoring case) into its error. */
async function refusingTakenName<T>(write: Promise<T>) {
	try {
		return await write;
	} catch (error) {
		if (isUniqueViolationOn({ error, column: 'occasion' })) throw sessionNameTaken();
		throw error;
	}
}

/**
 * Starts a session with the survey options it expects, so it never runs without them; starting
 * it again changes nothing. A name another session has is refused: that one is joined instead.
 */
export async function startSession({
	values,
	surveyOptionIds
}: {
	values: typeof schema.attendanceSession.$inferInsert & { id: string };
	surveyOptionIds: readonly string[];
}) {
	const started = await refusingTakenName(
		db.transaction(async (tx) => {
			const [started] = await tx
				.insert(schema.attendanceSession)
				.values(values)
				.onConflictDoNothing({ target: schema.attendanceSession.id })
				.returning({ id: schema.attendanceSession.id });
			const ids = [...new Set(surveyOptionIds)];
			if (started && ids.length > 0) {
				await tx
					.insert(schema.attendanceSessionToSurveyOption)
					.values(ids.map((optionId) => ({ a: values.id, b: optionId })));
			}
			return started;
		})
	);
	if (started) attendanceSessionPubsub.created();
}

/**
 * Changes a session; an absent field is left as it is. A name another session of the conference
 * has is refused. Ending keeps the time it first ended; reopening keeps its scans, so nobody is
 * scanned twice.
 */
export async function updateAttendanceSession({
	id,
	occasion,
	showOnCertificate,
	ended
}: {
	id: string;
	occasion?: string;
	showOnCertificate?: boolean;
	ended?: boolean;
}) {
	const endedAt = schema.attendanceSession.endedAt;
	await refusingTakenName(
		db
			.update(schema.attendanceSession)
			.set({
				occasion,
				showOnCertificate,
				endedAt: ended === undefined ? undefined : ended ? sql`coalesce(${endedAt}, now())` : null
			})
			.where(whereRows({ table: schema.attendanceSession, filter: { id } }))
	);
	attendanceSessionPubsub.updated(id);
}

/**
 * Refuses (INVALID_INPUT) a card in a session that hands out none, and a scan without a card in one
 * that does; once that one ended, any scan (CONFLICT). Other sessions take scans after their end:
 * those a device kept while it was offline arrive late. Cards are only handed out online.
 */
async function assertCardFitsSession({
	conferenceId,
	sessionId,
	accessCardId
}: {
	conferenceId: string;
	sessionId: string;
	accessCardId: string | undefined;
}) {
	const session = await findSession({ conferenceId, sessionId });
	const handsOutCards = session?.mode === 'BADGE';
	if (handsOutCards && session.ended) {
		throw apiError({ code: 'CONFLICT', message: m.sessionEndedNoAccessCards() });
	}
	if (handsOutCards === !!accessCardId) return;
	throw apiError({
		code: 'INVALID_INPUT',
		message: handsOutCards ? m.scanBadgeRequired() : m.sessionNoAccessCards()
	});
}

/** Turns the unique index refusing a card another participant of the conference carries into its error. */
async function refusingTakenCard<T>(write: Promise<T>) {
	try {
		return await write;
	} catch (error) {
		if (isUniqueViolationOn({ error, column: 'access_card_id' })) {
			throw apiError({ code: 'CONFLICT', message: m.accessCardTaken() });
		}
		throw error;
	}
}

/**
 * Records the scan of a person in a session of their conference, creating their participant row
 * when they have none yet. A session that hands out cards (`BADGE`) stores the card with the scan,
 * both or neither: any team member working in it may, which is what participant care set it up for.
 * Refuses a card another participant carries, a scan once such a session ended (both CONFLICT) and a
 * second scan in the session
 * (ALREADY_SCANNED), except that one with a card replaces the person's card and keeps the first
 * scan. Whether the check passed is decided here, as things stand when the scan is written. Returns
 * the entry's id.
 */
export async function recordScan({
	conferenceId,
	sessionId,
	userId,
	recordedById,
	accessCardId
}: {
	conferenceId: string;
	sessionId: string;
	userId: string;
	recordedById: string;
	accessCardId?: string;
}) {
	await assertCardFitsSession({ conferenceId, sessionId, accessCardId });
	const participantId = await ensureConferenceParticipant({ tx: db, conferenceId, userId });

	const scanned = await scanInSession({ sessionId, statusId: participantId });
	if (scanned && !accessCardId) {
		throw apiError({ code: 'ALREADY_SCANNED', message: m.alreadyScannedInSession() });
	}

	const checkPassed = await checkPassedForScan({ conferenceId, sessionId, userId });
	const entryId = await refusingTakenCard(
		db.transaction(async (tx) => {
			if (accessCardId) {
				await tx
					.update(schema.conferenceParticipant)
					.set({ accessCardId, updatedAt: new Date() })
					.where(whereRows({ table: schema.conferenceParticipant, filter: { id: participantId } }));
			}
			if (scanned) return scanned.id;
			const created = await tx
				.insert(schema.attendanceEntry)
				.values({ conferenceParticipantId: participantId, recordedById, sessionId, checkPassed })
				.returning({ id: schema.attendanceEntry.id })
				.then(assertFirstEntryExists);
			return created.id;
		})
	);

	conferenceParticipantPubsub.updated(participantId);
	if (scanned) return entryId;
	attendanceEntryPubsub.created();
	// The session's entry count changed, which its readers show
	attendanceSessionPubsub.updated(sessionId);
	return entryId;
}

type ParticipantWhere = NonNullable<
	NonNullable<Parameters<typeof db.query.conferenceParticipant.findMany>[0]>['where']
>;

/** Somebody holding a seat in the conference: a member of a seated delegation, or a role holder. */
const seatedIn = (conferenceId: string): ParticipantWhere => ({
	conferenceId,
	OR: [
		{ delegationMember: { delegation: { assignedRoleId: { isNotNull: true } } } },
		{ singleParticipant: { assignedRoleId: { isNotNull: true } } }
	]
});

/**
 * The entrance of a conference since `since` (the start of the caller's day), for the team's
 * overview: how many hold a seat, how many of them passed the entrance check of a checking
 * session since then, and how many of them are under age at the conference's start with their
 * application documents not complete (which for minors includes the guardians' signatures).
 * People without a birthday are not counted as under age.
 */
export async function entranceSummary({
	conferenceId,
	since
}: {
	conferenceId: string;
	since: Date;
}) {
	const conference = await db.query.conference.findFirst({
		where: { id: conferenceId },
		columns: { startConference: true, ageOfMajority: true }
	});
	if (!conference) return { expected: 0, checkedIn: 0, minorsWithoutConsent: 0 };
	const minorBirthdays = birthdayBoundsForAge({
		range: { lte: conference.ageOfMajority - 1 },
		startConference: conference.startConference
	});

	const [expected, checkedIn, minors] = await Promise.all([
		db.query.conferenceParticipant.findMany({
			where: seatedIn(conferenceId),
			columns: { id: true }
		}),
		db.query.conferenceParticipant.findMany({
			where: {
				AND: [
					seatedIn(conferenceId),
					{
						attendanceEntries: {
							timestamp: { gte: since },
							checkPassed: true,
							session: { mode: 'CHECK' }
						}
					}
				]
			},
			columns: { id: true }
		}),
		db.query.conferenceParticipant.findMany({
			where: {
				AND: [
					seatedIn(conferenceId),
					// without a birthday a minor too
					{
						user: {
							OR: [
								{ birthday: { gt: minorBirthdays.gt ?? new Date(0) } },
								{ birthday: { isNull: true } }
							]
						}
					}
				]
			},
			columns: { id: true }
		})
	]);
	const documents = summaryByParticipant(
		minors.length === 0
			? []
			: await documentStatusesOf({ conferenceId, participantIds: minors.map(({ id }) => id) })
	);
	const withoutConsent = minors.filter(({ id }) => documentsOpen(documents.get(id)));
	return {
		expected: expected.length,
		checkedIn: checkedIn.length,
		minorsWithoutConsent: withoutConsent.length
	};
}
