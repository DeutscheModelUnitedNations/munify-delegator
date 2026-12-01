CREATE TYPE "personal_data_export_status" AS ENUM('QUEUED', 'RUNNING', 'READY', 'FAILED', 'EXPIRED');--> statement-breakpoint
CREATE TABLE "personal_data_export" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"subject_user_id" text NOT NULL,
	"requested_by_id" text,
	"locale" text NOT NULL,
	"status" "personal_data_export_status" DEFAULT 'QUEUED'::"personal_data_export_status" NOT NULL,
	"error" text,
	"started_at" timestamp(3),
	"finished_at" timestamp(3),
	"expires_at" timestamp(3),
	"downloaded_at" timestamp(3),
	"file_id" text
);
--> statement-breakpoint
CREATE INDEX "personal_data_export_subject_user_id_created_at_idx" ON "personal_data_export" ("subject_user_id","created_at");--> statement-breakpoint
ALTER TABLE "personal_data_export" ADD CONSTRAINT "personal_data_export_requested_by_id_user_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "personal_data_export" ADD CONSTRAINT "personal_data_export_file_id_stored_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "stored_file"("id") ON UPDATE CASCADE;