CREATE TYPE "unassigned_scan_reason" AS ENUM('noCode', 'otherCode', 'notRegistered', 'pageUnreadable', 'failed');--> statement-breakpoint
CREATE TABLE "unassigned_scan" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"user_id" text NOT NULL,
	"access_name" text NOT NULL,
	"file_name" text NOT NULL,
	"page" integer NOT NULL,
	"file_id" text NOT NULL,
	"reason" "unassigned_scan_reason" NOT NULL,
	"conference_id" text
);
--> statement-breakpoint
CREATE INDEX "unassigned_scan_user_id_idx" ON "unassigned_scan" ("user_id");--> statement-breakpoint
CREATE INDEX "unassigned_scan_created_at_idx" ON "unassigned_scan" ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "unassigned_scan_file_id_key" ON "unassigned_scan" ("file_id");--> statement-breakpoint
ALTER TABLE "unassigned_scan" ADD CONSTRAINT "unassigned_scan_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "unassigned_scan" ADD CONSTRAINT "unassigned_scan_file_id_stored_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "stored_file"("id") ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "unassigned_scan" ADD CONSTRAINT "unassigned_scan_conference_id_conference_id_fkey" FOREIGN KEY ("conference_id") REFERENCES "conference"("id") ON DELETE SET NULL ON UPDATE CASCADE;