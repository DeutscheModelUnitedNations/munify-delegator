ALTER TYPE "document_invalidation" ADD VALUE 'RESET';--> statement-breakpoint
ALTER TABLE "guardian_sheet" ADD COLUMN "downloaded_at" timestamp(3);
--> statement-breakpoint
-- sheets issued before downloads were recorded may have been printed: they count as downloaded
UPDATE "guardian_sheet" SET "downloaded_at" = "created_at";
--> statement-breakpoint
-- the guardians' sheet is called a document now; the locked step's title cannot be edited
UPDATE "conference_document" SET "title" = 'Dokument abschicken' WHERE "step" = 'GUARDIAN_POST' AND "title" = 'Blatt abschicken';
