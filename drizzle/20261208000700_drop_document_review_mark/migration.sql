-- "in Prüfung" is gone: only the team's problem mark stays (`#lib/documents/status`). The other
-- marks are deleted; the statistics' participant status, which reads the marks, is rebuilt as in
-- `digital_documents` without them.
DELETE FROM "participant_document_review" WHERE "review"::text = 'NEEDS_HUMAN_REVIEW';--> statement-breakpoint
DROP MATERIALIZED VIEW "statistics_participant_status";--> statement-breakpoint
ALTER TABLE "participant_document_review" ALTER COLUMN "review" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "document_review";--> statement-breakpoint
CREATE TYPE "document_review" AS ENUM('PROBLEM');--> statement-breakpoint
ALTER TABLE "participant_document_review" ALTER COLUMN "review" SET DATA TYPE "document_review" USING "review"::"document_review";--> statement-breakpoint
CREATE MATERIALIZED VIEW "statistics_participant_status" AS
WITH expected AS (
	SELECT
		conference_id,
		user_id,
		(array_agg(CASE kind
			WHEN 'DELEGATION_MEMBER' THEN 'DELEGATE'
			WHEN 'SINGLE_PARTICIPANT' THEN 'SINGLE'
			ELSE 'SUPERVISOR' END))[1] AS participation
	FROM statistics_participation
	WHERE (kind IN ('DELEGATION_MEMBER', 'SINGLE_PARTICIPANT') AND has_role)
		OR (kind = 'SUPERVISOR' AND attends)
	GROUP BY conference_id, user_id
),
statuses AS (
	SELECT
		coalesce(s.conference_id, e.conference_id) AS conference_id,
		coalesce(s.user_id, e.user_id) AS user_id,
		e.user_id IS NOT NULL AS expected,
		s.id IS NOT NULL AS has_status,
		s.id AS participant_id,
		e.participation,
		s.payment_status,
		coalesce(s.did_attend, false) AS did_attend
	FROM conference_participant s
	FULL JOIN expected e ON e.conference_id = s.conference_id AND e.user_id = s.user_id
),
judged AS (
	SELECT
		ps.*,
		(select coalesce(
			(array_agg(x.st order by array_position(array['PROBLEM', 'RESIGN', 'IN_PROGRESS', 'OPEN', 'AWAITING_GUARDIAN', 'COMPLETE'], x.st)))[1],
			'NOT_REQUIRED')
			from (
				select case
					when r.review = 'PROBLEM' then 'PROBLEM'
					when exists (select 1 from document_signature ds
						where ds.participant_id = ps.participant_id and ds.document_id = doc.id and ds.invalidated_at is null)
					then (case
						when doc.needs_guardian_signature and (u.birthday is not null and date_part('year', age(conf.start_conference::date, u.birthday::date)) < 18)
							and not exists (
								select 1 from guardian_sheet gs
								join guardian_sheet_signature gss on gss.sheet_id = gs.id
								join document_signature gds on gds.id = gss.signature_id and gds.document_id = doc.id
								where gs.participant_id = ps.participant_id and gs.superseded_at is null
									and (select count(distinct gr.guardian_index) from guardian_sheet_reading gr
										where gr.sheet_id = gs.id and gr.document_id = doc.id and gr.signed = 'YES')
										>= cardinality(gs.guardian_names))
						then 'AWAITING_GUARDIAN' else 'COMPLETE' end)
					when exists (select 1 from document_signature ds
						where ds.participant_id = ps.participant_id and ds.document_id = doc.id) then 'RESIGN'
					when exists (select 1 from document_progress dp
						where dp.participant_id = ps.participant_id and dp.document_id = doc.id) then 'IN_PROGRESS'
					else 'OPEN' end as st
				from conference_document doc
				left join participant_document_review r
					on r.participant_id = ps.participant_id and r.document_id = doc.id
				where ps.participant_id is not null and doc.conference_id = ps.conference_id
					and doc.kind = 'SIGNED' and doc.current_version_id is not null
					and (ps.participation)::document_participation = any(doc.audience)
					and (doc.condition_facts is null
						or ((ps.participation)::text || ':' || coalesce(((u.birthday is not null and date_part('year', age(conf.start_conference::date, u.birthday::date)) < 18))::text, 'true')) = any(doc.condition_facts)
						or (((u.birthday is not null and date_part('year', age(conf.start_conference::date, u.birthday::date)) < 18)) is null and ((ps.participation)::text || ':false') = any(doc.condition_facts)))
			) x) AS documents_status
	FROM statuses ps
	JOIN conference conf ON conf.id = ps.conference_id
	JOIN "user" u ON u.id = ps.user_id
)
SELECT
	conference_id,
	expected,
	has_status,
	payment_status,
	documents_status = 'COMPLETE' AS postal_done,
	documents_status = 'PROBLEM' AS postal_problem,
	did_attend,
	count(*)::int AS count
FROM judged
GROUP BY 1, 2, 3, 4, 5, 6, 7
WITH DATA;--> statement-breakpoint
CREATE UNIQUE INDEX "statistics_participant_status_key" ON "statistics_participant_status" (
	"conference_id", "expected", "has_status", "payment_status", "postal_done", "postal_problem",
	"did_attend"
) NULLS NOT DISTINCT;
