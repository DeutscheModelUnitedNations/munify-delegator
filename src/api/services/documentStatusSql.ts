import { sql, type SQL, type SQLWrapper } from 'drizzle-orm';
import { DOCUMENT_SUMMARY_ORDER } from '#lib/documents/status';

/**
 * A person's application documents summed up in SQL, as `documentsStatusOf` sums up
 * `documentStatusOf` (`#lib/documents/status`, `documentStatusService.ts`), for queries that sort,
 * filter or page by it (the participants table, the mail sweep). Per published document asking the
 * person's part (its audience, and whether its published text shows anything for them by `condition_facts`, as `documentApplies`): the team's review first, then a valid signature (waiting for a minor's guardians
 * until every guardian on the current sheet signed), a taken back one, saved answers; the
 * weightiest of those wins, `NOT_REQUIRED` when no document asks.
 */

/** A column, an expression, or an id bound as a parameter. */
type Expr = SQLWrapper | string;

export function documentsStatusSql({
	participantId,
	conferenceId,
	participation,
	minor
}: {
	/** The `conference_participant` id; null gives `NOT_REQUIRED`. */
	participantId: Expr;
	conferenceId: Expr;
	/** `DELEGATE`, `SINGLE`, `SUPERVISOR` (attending) or null. */
	participation: SQL;
	/** Whether the person is a minor at the conference. */
	minor: SQL;
}) {
	return sql`(select coalesce(
	(array_agg(x.st order by array_position(array[${sql.join(
		DOCUMENT_SUMMARY_ORDER.map((status) => sql.raw(`'${status}'`)),
		sql`, `
	)}], x.st)))[1],
	'NOT_REQUIRED')
	from (
		select case
			when r.review = 'PROBLEM' then 'PROBLEM'
			when exists (select 1 from document_signature ds
				where ds.participant_id = ${participantId} and ds.document_id = doc.id and ds.invalidated_at is null)
			then (case
				when doc.needs_guardian_signature and ${minor}
					and not exists (
						select 1 from guardian_sheet gs
						join guardian_sheet_signature gss on gss.sheet_id = gs.id
						join document_signature gds on gds.id = gss.signature_id and gds.document_id = doc.id
						where gs.participant_id = ${participantId} and gs.superseded_at is null
							and (select count(distinct gr.guardian_index) from guardian_sheet_reading gr
								where gr.sheet_id = gs.id and gr.document_id = doc.id and gr.signed = 'YES')
								>= cardinality(gs.guardian_names))
				then 'AWAITING_GUARDIAN' else 'COMPLETE' end)
			when exists (select 1 from document_signature ds
				where ds.participant_id = ${participantId} and ds.document_id = doc.id
					and ds.invalidated_reason is distinct from 'RESET') then 'RESIGN'
			when exists (select 1 from document_progress dp
				where dp.participant_id = ${participantId} and dp.document_id = doc.id) then 'IN_PROGRESS'
			else 'OPEN' end as st
		from conference_document doc
		left join participant_document_review r
			on r.participant_id = ${participantId} and r.document_id = doc.id
		where ${participantId} is not null and doc.conference_id = ${conferenceId}
			and doc.kind = 'SIGNED' and doc.current_version_id is not null
			and (${participation})::document_participation = any(doc.audience)
			and (doc.condition_facts is null
				or ((${participation})::text || ':' || coalesce((${minor})::text, 'true')) = any(doc.condition_facts)
				or ((${minor}) is null and ((${participation})::text || ':false') = any(doc.condition_facts)))
	) x)`;
}

/**
 * A person's age in whole years on a conference's first day, in SQL as `getAgeAtConference` counts
 * it; null without a birthday.
 */
export const ageAtConferenceSql = ({
	birthday,
	conference
}: {
	/** The person's `birthday` column. */
	birthday: SQL;
	/** The conference's table alias. */
	conference: SQL;
}) => sql`date_part('year', age(${conference}.start_conference::date, ${birthday}::date))`;

/**
 * Whether a person is a minor at a conference, in SQL as `ofAgeAtConference` says it: below the
 * conference's age of majority on its first day, or without a birthday.
 */
export const minorAtConferenceSql = ({
	birthday,
	conference
}: {
	/** The person's `birthday` column. */
	birthday: SQL;
	/** The conference's table alias. */
	conference: SQL;
}) =>
	sql`(${birthday} is null or ${ageAtConferenceSql({ birthday, conference })} < ${conference}.age_of_majority)`;

/** Whether the conference has published a document people sign. */
export const hasSignedDocumentsSql = (conferenceId: Expr) => sql`exists (
	select 1 from conference_document hd
	where hd.conference_id = ${conferenceId} and hd.kind = 'SIGNED' and hd.current_version_id is not null)`;
