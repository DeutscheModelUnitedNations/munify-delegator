CREATE TYPE "paper_no_review_reason" AS ENUM('DUPLICATE', 'WRONG_AGENDA_ITEM', 'WRONG_PAPER_TYPE', 'NOT_REVIEWABLE', 'DIPLOMATIC_CODE', 'OTHER');--> statement-breakpoint
ALTER TYPE "paper_status" ADD VALUE 'NOT_REVIEWED';--> statement-breakpoint
ALTER TYPE "email_kind" ADD VALUE 'PAPER_NOT_REVIEWED';--> statement-breakpoint
ALTER TABLE "paper_review" ADD COLUMN "no_review_reason" "paper_no_review_reason";--> statement-breakpoint
ALTER TABLE "paper_review" ADD COLUMN "duplicate_of_paper_id" text;--> statement-breakpoint
ALTER TABLE "paper_review_draft" ADD COLUMN "no_review_reason" "paper_no_review_reason";--> statement-breakpoint
ALTER TABLE "paper_review_draft" ADD COLUMN "duplicate_of_paper_id" text;--> statement-breakpoint
ALTER TABLE "paper_review" ADD CONSTRAINT "paper_review_duplicate_of_paper_id_paper_id_fkey" FOREIGN KEY ("duplicate_of_paper_id") REFERENCES "paper"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "paper_review_draft" ADD CONSTRAINT "paper_review_draft_duplicate_of_paper_id_paper_id_fkey" FOREIGN KEY ("duplicate_of_paper_id") REFERENCES "paper"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "paper_review" ADD CONSTRAINT "paper_review_no_review_reason_iff_not_reviewed" CHECK (("status_after"::text is not distinct from 'NOT_REVIEWED') = ("no_review_reason" is not null));--> statement-breakpoint
ALTER TABLE "paper_review" ADD CONSTRAINT "paper_review_duplicate_only_for_duplicate" CHECK ("duplicate_of_paper_id" is null or "no_review_reason"::text is not distinct from 'DUPLICATE');--> statement-breakpoint
ALTER TABLE "paper_review_draft" ADD CONSTRAINT "paper_review_draft_no_review_reason_only_not_reviewed" CHECK ("no_review_reason" is null or "status_after"::text = 'NOT_REVIEWED');--> statement-breakpoint
ALTER TABLE "paper_review_draft" ADD CONSTRAINT "paper_review_draft_duplicate_only_for_duplicate" CHECK ("duplicate_of_paper_id" is null or "no_review_reason"::text is not distinct from 'DUPLICATE');--> statement-breakpoint
ALTER TABLE "paper_review_draft" DROP CONSTRAINT "paper_review_draft_status_after_verdict", ADD CONSTRAINT "paper_review_draft_status_after_verdict" CHECK ("status_after"::text in ('CHANGES_REQUESTED', 'ACCEPTED', 'NOT_REVIEWED'));--> statement-breakpoint
-- A review (or review draft) giving no feedback because the paper is a duplicate names the paper
-- that counts instead: another handed-in paper of the same delegation, so the authors can open
-- it (`docs/plans/paper-no-review.md`).
CREATE FUNCTION "paper_review_duplicate_same_delegation"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
	reviewed_paper_id text;
BEGIN
	IF NEW.duplicate_of_paper_id IS NULL THEN
		RETURN NULL;
	END IF;
	IF TG_TABLE_NAME = 'paper_review' THEN
		SELECT paper_id INTO reviewed_paper_id FROM paper_version WHERE id = NEW.paper_version_id;
	ELSE
		reviewed_paper_id := NEW.paper_id;
	END IF;
	IF reviewed_paper_id IS NULL THEN
		RETURN NULL;
	END IF;
	IF NEW.duplicate_of_paper_id = reviewed_paper_id OR NOT EXISTS (
		SELECT 1 FROM paper duplicate JOIN paper reviewed ON reviewed.id = reviewed_paper_id
		WHERE duplicate.id = NEW.duplicate_of_paper_id
			AND duplicate.delegation_id = reviewed.delegation_id
			-- one its readers can open: handed in, and not sent back itself
			AND duplicate.status::text NOT IN ('DRAFT', 'NOT_REVIEWED')
	) THEN
		RAISE EXCEPTION 'a % row names a duplicate that is no other handed-in paper of the same delegation', TG_TABLE_NAME
			USING ERRCODE = 'check_violation', CONSTRAINT = TG_TABLE_NAME || '_duplicate_same_delegation';
	END IF;
	RETURN NULL;
END $$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "paper_review_duplicate_same_delegation" AFTER INSERT OR UPDATE ON "paper_review"
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "paper_review_duplicate_same_delegation"();--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "paper_review_draft_duplicate_same_delegation" AFTER INSERT OR UPDATE ON "paper_review_draft"
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "paper_review_duplicate_same_delegation"();
--> statement-breakpoint
-- A review without feedback is no review for the statistics: a paper handed in again after one
-- counts as waiting, not as reviewed (`has_review`). `::text`: the new enum value cannot be used
-- in the transaction that adds it.
DROP MATERIALIZED VIEW "statistics_papers";--> statement-breakpoint
CREATE MATERIALIZED VIEW "statistics_papers" AS
SELECT
	d.conference_id,
	p.type,
	p.status,
	EXISTS (
		SELECT 1
		FROM paper_version v
		JOIN paper_review r ON r.paper_version_id = v.id
		WHERE v.paper_id = p.id AND r.status_after::text <> 'NOT_REVIEWED'
	) AS has_review,
	co.id AS committee_id,
	co.name AS committee_name,
	co.abbreviation AS committee_abbreviation,
	count(*)::int AS count
FROM paper p
JOIN delegation d ON d.id = p.delegation_id
LEFT JOIN committee_agenda_item ai ON ai.id = p.agenda_item_id
LEFT JOIN committee co ON co.id = ai.committee_id
GROUP BY 1, 2, 3, 4, 5, 6, 7
WITH DATA;--> statement-breakpoint
CREATE UNIQUE INDEX "statistics_papers_key" ON "statistics_papers" (
	"conference_id", "type", "status", "has_review", "committee_id"
) NULLS NOT DISTINCT;
