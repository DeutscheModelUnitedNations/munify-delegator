ALTER TABLE "conference_document" DROP CONSTRAINT "conference_document_guardian_count";--> statement-breakpoint
ALTER TABLE "document_template" DROP CONSTRAINT "document_template_guardian_count";--> statement-breakpoint
ALTER TABLE "conference_document" DROP COLUMN "guardian_count";--> statement-breakpoint
ALTER TABLE "document_template" DROP COLUMN "audience";--> statement-breakpoint
ALTER TABLE "document_template" DROP COLUMN "needs_guardian_signature";--> statement-breakpoint
ALTER TABLE "document_template" DROP COLUMN "guardian_count";--> statement-breakpoint
ALTER TABLE "document_template" DROP COLUMN "guardian_text";