CREATE TYPE "review_feedback_tag" AS ENUM('CLEAR', 'SPECIFIC', 'ACTIONABLE', 'ENCOURAGING', 'TOO_SHORT', 'HARD_TO_UNDERSTAND', 'TOO_HARSH');--> statement-breakpoint
CREATE TABLE "review_feedback" (
	"id" text PRIMARY KEY,
	"conference_id" text NOT NULL,
	"reviewer_id" text,
	"rating" integer NOT NULL,
	"tags" "review_feedback_tag"[] DEFAULT '{}'::"review_feedback_tag"[] NOT NULL,
	"review_outcome" "paper_status" NOT NULL,
	"paper_type" "paper_type" NOT NULL,
	"week" date NOT NULL,
	CONSTRAINT "review_feedback_rating_range" CHECK ("rating" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "review_feedback_receipt" (
	"paper_review_id" text PRIMARY KEY
);
--> statement-breakpoint
ALTER TABLE "conference" ADD COLUMN "review_feedback_survey" boolean DEFAULT true NOT NULL;--> statement-breakpoint
CREATE INDEX "review_feedback_conference_id_idx" ON "review_feedback" ("conference_id");--> statement-breakpoint
CREATE INDEX "review_feedback_reviewer_id_idx" ON "review_feedback" ("reviewer_id");--> statement-breakpoint
ALTER TABLE "review_feedback" ADD CONSTRAINT "review_feedback_conference_id_conference_id_fkey" FOREIGN KEY ("conference_id") REFERENCES "conference"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "review_feedback" ADD CONSTRAINT "review_feedback_reviewer_id_user_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "review_feedback_receipt" ADD CONSTRAINT "review_feedback_receipt_paper_review_id_paper_review_id_fkey" FOREIGN KEY ("paper_review_id") REFERENCES "paper_review"("id") ON DELETE CASCADE ON UPDATE CASCADE;