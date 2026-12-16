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
ALTER TABLE "paper_review_draft" DROP CONSTRAINT "paper_review_draft_status_after_verdict", ADD CONSTRAINT "paper_review_draft_status_after_verdict" CHECK ("status_after"::text in ('CHANGES_REQUESTED', 'ACCEPTED', 'NOT_REVIEWED'));
