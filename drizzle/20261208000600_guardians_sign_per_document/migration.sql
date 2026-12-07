ALTER TABLE "conference_document" ADD COLUMN "guardians_sign" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "conference_document_version" ADD COLUMN "needs_guardian_signature" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "document_template" ADD COLUMN "guardians_sign" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Guardians signing was decided by fields marked for their consent; it is the document's now.
UPDATE "document_template" SET "guardians_sign" = true
WHERE "kind" = 'SIGNED' AND jsonb_path_exists("content", '$.** ? (@.guardianConsent == true)');--> statement-breakpoint
UPDATE "conference_document" SET "guardians_sign" = true
WHERE "kind" = 'SIGNED' AND "step" IS NULL
	AND ("needs_guardian_signature" OR jsonb_path_exists("draft_content", '$.** ? (@.guardianConsent == true)'));--> statement-breakpoint
UPDATE "conference_document_version" AS "version" SET "needs_guardian_signature" = true
FROM "conference_document" AS "document"
WHERE "document"."id" = "version"."document_id" AND "document"."kind" = 'SIGNED'
	AND (jsonb_path_exists("version"."content", '$.** ? (@.guardianConsent == true)')
		OR ("version"."id" = "document"."current_version_id" AND "document"."needs_guardian_signature"));
