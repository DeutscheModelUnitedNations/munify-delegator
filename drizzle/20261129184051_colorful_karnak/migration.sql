ALTER TABLE "paper_version" ADD COLUMN "edited_by_team" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "paper_version" ADD COLUMN "edited_by_user_id" text;--> statement-breakpoint
ALTER TABLE "paper_version" ADD CONSTRAINT "paper_version_edited_by_user_id_user_id_fkey" FOREIGN KEY ("edited_by_user_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;