ALTER TABLE "paper_review_draft" ADD COLUMN "started_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL;--> statement-breakpoint
-- Drafts already there began when they were created.
UPDATE "paper_review_draft" SET "started_at" = "created_at";
