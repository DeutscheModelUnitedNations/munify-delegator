ALTER TABLE "conference" ADD COLUMN "nsa_introduction_papers" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "conference" ADD COLUMN "nsa_position_papers" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "conference" ADD COLUMN "nsa_working_papers" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "conference" ADD COLUMN "nation_position_papers" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "conference" ADD COLUMN "nation_working_papers" boolean DEFAULT true NOT NULL;--> statement-breakpoint
-- Conferences that existed before keep what they offered: non-state actors wrote all three types.
UPDATE "conference" SET "nsa_introduction_papers" = true, "nsa_working_papers" = true;
