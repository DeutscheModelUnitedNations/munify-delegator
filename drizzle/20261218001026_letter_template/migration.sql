CREATE TYPE "letter_kind" AS ENUM('INVITATION', 'REGISTRATION_CONFIRMATION', 'EXEMPTION_REQUEST');--> statement-breakpoint
CREATE TABLE "letter_template" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"conference_id" text NOT NULL,
	"kind" "letter_kind" NOT NULL,
	"locale" text NOT NULL,
	"body" text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "letter_template_conference_id_kind_locale_key" ON "letter_template" ("conference_id","kind","locale");--> statement-breakpoint
ALTER TABLE "letter_template" ADD CONSTRAINT "letter_template_conference_id_conference_id_fkey" FOREIGN KEY ("conference_id") REFERENCES "conference"("id") ON DELETE CASCADE ON UPDATE CASCADE;