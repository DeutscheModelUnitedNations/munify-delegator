import { db, schema, type Transaction } from '#api/db/db';
import { sql, type SQL } from 'drizzle-orm';
import { whereRows } from '#api/db/whereRows';
import { m } from '#lib/paraglide/messages';
import { apiError } from '#api/services/errors';
import { assertFirstEntryExists } from '@m1212e/rumble';
import { waitingListEntryPubsub } from '#api/pubsub';
import { resolveSchoolChoice, type SchoolChoice } from '#api/handlers/school/schoolService';
import { waitingListOpen } from '#lib/helpers/applicationReadiness';

/**
 * Refuses (CONFLICT) a waiting list entry the conference cannot take. The waiting list opens once the
 * conference stops taking applications and stays open through the preparation (`waitingListOpen`),
 * and it is for people without a place, so an applicant who was given a role cannot join it.
 * Rejected applicants keep their registration and are sent here (`ApplicationRejected`), so a
 * registration alone does not count. Until the assignment is released nobody who sent an
 * application knows whether they have a place, and refusing only those who do would tell them, so
 * every applicant waits for the release - which only reaches them from the preparation on, the
 * registration stage shows the selection whatever the team released. A registration that was never
 * sent takes no part in the assignment (`applyDraft` seats sent ones only), so it waits for nothing,
 * unless the team gave it a role by hand, which stays as secret until the release.
 */
async function assertWaitingListOpenFor({
	conferenceId,
	userId
}: {
	conferenceId: string;
	userId: string;
}) {
	const where = { conferenceId, userId };
	// a registration names the conference and the user through the person's part in it
	const registration = { participant: where };
	const [conference, existing, singleParticipant, delegationMember] = await Promise.all([
		db.query.conference.findFirst({
			where: { id: conferenceId },
			columns: {
				state: true,
				assignmentReleased: true,
				applicationDeadline: true,
				registrationDeadlineGracePeriodMinutes: true
			}
		}),
		db.query.waitingListEntry.findFirst({ where, columns: { id: true } }),
		db.query.singleParticipant.findFirst({
			where: registration,
			columns: { assignedRoleId: true, applied: true }
		}),
		db.query.delegationMember.findFirst({
			where: registration,
			columns: { id: true },
			with: { delegation: { columns: { assignedRoleId: true, applied: true } } }
		})
	]);

	if (!conference) throw apiError({ code: 'NOT_FOUND', message: m.conferenceNotFound() });
	const refusal = waitingListRefusal({
		conference,
		alreadyOnList: !!existing,
		registrations: [singleParticipant, delegationMember?.delegation].filter(
			(registration) => registration !== undefined
		)
	});
	if (refusal) throw apiError({ code: 'CONFLICT', message: refusal() });
}

/**
 * Why the conference's waiting list does not take the caller, as the message to refuse them with,
 * or undefined when it does (see `assertWaitingListOpenFor`). `now` is a timestamp in milliseconds.
 */
export function waitingListRefusal({
	conference,
	alreadyOnList,
	registrations,
	now = Date.now()
}: {
	conference: Parameters<typeof waitingListOpen>[0]['conference'] & {
		assignmentReleased: boolean;
	};
	alreadyOnList: boolean;
	/** The caller's single participant registration and delegation, if any. */
	registrations: { assignedRoleId: string | null; applied: boolean }[];
	now?: number;
}): (() => string) | undefined {
	if (!waitingListOpen({ conference, now })) return m.waitingListNotOpen;
	if (alreadyOnList) return m.waitingListAlreadyOn;
	const outcomeShown = conference.state === 'PREPARATION' && conference.assignmentReleased;
	// A role, too, stays the team's secret until the outcome shows, sent application or not.
	const awaitsOutcome = registrations.some(
		(registration) => registration.applied || holdsRole(registration)
	);
	if (awaitsOutcome && !outcomeShown) {
		return m.waitingListAfterAssignmentRelease;
	}
	if (registrations.some(holdsRole)) return m.waitingListAlreadyAccepted;
	return undefined;
}

/** Whether a single participant was given a role, or a delegation a nation or non-state actor. */
function holdsRole(registration: { assignedRoleId: string | null }) {
	return Boolean(registration.assignedRoleId);
}

/**
 * Marks the user's waiting list entry in the conference as given a seat, keeping the date it
 * first was, and answers with the school the entry named so the new registration can carry it.
 * Not every user the team seats came from the waiting list: then this changes nothing.
 */
export async function markSeatedFromWaitingList({
	tx,
	conferenceId,
	userId
}: {
	tx: Transaction;
	conferenceId: string;
	userId: string;
}): Promise<{ schoolId: string | null } | undefined> {
	const [entry] = await tx
		.update(schema.waitingListEntry)
		.set({ assignedAt: sql`coalesce(${schema.waitingListEntry.assignedAt}, now())` })
		.where(whereRows({ table: schema.waitingListEntry, filter: { conferenceId, userId } }))
		.returning({ id: schema.waitingListEntry.id, schoolId: schema.waitingListEntry.schoolId });
	if (!entry) return undefined;
	waitingListEntryPubsub.updated(entry.id);
	return { schoolId: entry.schoolId };
}

/**
 * Whether the entrant of the `waiting_list_entry` row aliased `entry` sent an application to its
 * conference that was given no place. They kept the deadline, so the team seats them before
 * everybody who did not (`WAITING_LIST_ORDER`). The application stays where it is: joining the
 * waiting list takes nothing away, only a seat from it does (`clearParticipation`). An accepted
 * applicant cannot join (`waitingListRefusal`), so a role here was given by hand after joining, and
 * that person waits for nothing.
 */
export function rejectedApplicationSql(entry: 'w'): SQL {
	const row = sql.raw(entry);
	return sql`exists (
		select 1 from conference_participant cp
		left join single_participant sp on sp.conference_participant_id = cp.id
		left join delegation_member dm on dm.conference_participant_id = cp.id
		left join delegation d on d.id = dm.delegation_id
		where cp.user_id = ${row}.user_id and cp.conference_id = ${row}.conference_id
			and (
				(sp.applied and sp.assigned_role_id is null)
				or (d.applied and d.assigned_role_id is null)
			)
	)`;
}

/**
 * The order the team works through the waiting list in: rejected applicants first
 * (`rejectedApplicationSql`), then everybody else, each first come, first served.
 */
export const WAITING_LIST_ORDER = sql`${rejectedApplicationSql('w')} desc, w.created_at, w.id`;

/** Which of the waiting list entries `ids` belong to a rejected applicant (`rejectedApplicationSql`). */
export async function rejectedApplicationEntries(ids: readonly string[]): Promise<Set<string>> {
	if (ids.length === 0) return new Set();
	const result = await db.execute<{ id: string }>(sql`
		select w.id from waiting_list_entry w
		where w.id in (${sql.join(
			ids.map((id) => sql`${id}`),
			sql`, `
		)}) and ${rejectedApplicationSql('w')}`);
	return new Set(result.rows.map((row) => row.id));
}

/** How the team rated an entrant's application in the sighting (`assignment_review`). */
export interface EntrantApplicationReview {
	reviewId: string;
	evaluation: number | null;
	note: string | null;
}

/**
 * The sighting's review of the application each of the waiting list entries `ids` has in its
 * conference, by entry id: what the team triaging the list goes by, alongside the order. A person
 * has one part per conference, so one application and at most one review. Entries without one are
 * left out. Who may read it is the caller's to decide (`assignmentReview`'s read ability).
 */
export async function applicationReviewsOfEntries(
	ids: readonly string[]
): Promise<Map<string, EntrantApplicationReview>> {
	if (ids.length === 0) return new Map();
	const result = await db.execute<{
		entry_id: string;
		review_id: string;
		evaluation: number | null;
		note: string | null;
	}>(sql`
		select w.id as entry_id, ar.id as review_id, ar.evaluation, ar.note
		from waiting_list_entry w
		join conference_participant cp on cp.user_id = w.user_id and cp.conference_id = w.conference_id
		left join single_participant sp on sp.conference_participant_id = cp.id
		left join delegation_member dm on dm.conference_participant_id = cp.id
		join assignment_review ar on ar.single_participant_id = sp.id or ar.delegation_id = dm.delegation_id
		where w.id in (${sql.join(
			ids.map((id) => sql`${id}`),
			sql`, `
		)})`);
	return new Map(
		result.rows.map((row) => [
			row.entry_id,
			{ reviewId: row.review_id, evaluation: row.evaluation, note: row.note }
		])
	);
}

/** What an entrant writes about themselves; on an update, a field left out stays as it is. */
type EntryTexts = {
	motivation?: string | null;
	experience?: string | null;
	requests?: string | null;
};

/**
 * Puts the user on the conference's waiting list, with the school they name, if the list is open
 * to them (`assertWaitingListOpenFor`). Returns the entry's id.
 */
export async function createWaitingListEntry({
	conferenceId,
	userId,
	school,
	texts
}: {
	conferenceId: string;
	userId: string;
	school: SchoolChoice;
	texts: { motivation: string; experience: string; requests?: string | null };
}) {
	await assertWaitingListOpenFor({ conferenceId, userId });
	const created = await db.transaction(async (tx) =>
		tx
			.insert(schema.waitingListEntry)
			.values({
				conferenceId,
				userId,
				schoolId: (await resolveSchoolChoice({ choice: school, tx })) ?? undefined,
				...texts,
				requests: texts.requests ?? undefined
			})
			.returning({ id: schema.waitingListEntry.id })
			.then(assertFirstEntryExists)
	);
	waitingListEntryPubsub.created();
	return created.id;
}

/**
 * Changes the given fields of an entry the caller may update (`assertCanUpdateWaitingListEntry`):
 * `null` clears the requests and keeps the motivation and experience, which are never empty. The school is
 * resolved in the same transaction, so a refused update creates no school.
 */
export async function updateWaitingListEntry({
	id,
	school,
	texts,
	hidden
}: {
	id: string;
	school: SchoolChoice;
	texts: EntryTexts;
	hidden?: boolean | null;
}) {
	await db.transaction(async (tx) => {
		await tx
			.update(schema.waitingListEntry)
			.set({
				schoolId: await resolveSchoolChoice({ choice: school, tx }),
				motivation: texts.motivation ?? undefined,
				experience: texts.experience ?? undefined,
				requests: texts.requests,
				hidden: hidden ?? undefined,
				updatedAt: new Date()
			})
			.where(whereRows({ table: schema.waitingListEntry, filter: { id } }));
	});
	waitingListEntryPubsub.updated(id);
}
