CREATE TYPE "document_invalidation" AS ENUM('NEW_VERSION', 'DETAILS_CHANGED', 'TEAM', 'RESET');--> statement-breakpoint
CREATE TYPE "document_kind" AS ENUM('SIGNED', 'REFERENCE');--> statement-breakpoint
CREATE TYPE "document_participation" AS ENUM('DELEGATE', 'SINGLE', 'SUPERVISOR');--> statement-breakpoint
CREATE TYPE "document_review" AS ENUM('PROBLEM');--> statement-breakpoint
CREATE TYPE "document_signature_via" AS ENUM('DIGITAL', 'PAPER');--> statement-breakpoint
CREATE TYPE "document_step" AS ENUM('INFO', 'DETAILS', 'AGE', 'GUARDIAN_SHEET', 'GUARDIAN_POST', 'DONE');--> statement-breakpoint
CREATE TYPE "guardian_reading_source" AS ENUM('SCAN', 'MANUAL');--> statement-breakpoint
CREATE TYPE "guardian_reading_value" AS ENUM('YES', 'NO', 'UNCLEAR');--> statement-breakpoint
ALTER TYPE "email_kind" ADD VALUE 'DOCUMENTS_SIGNED';--> statement-breakpoint
CREATE TABLE "conference_document" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"conference_id" text NOT NULL,
	"template_id" text,
	"title" text NOT NULL,
	"kind" "document_kind" NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"guardians_sign" boolean DEFAULT false NOT NULL,
	"audience" "document_participation"[] DEFAULT '{}'::"document_participation"[] NOT NULL,
	"needs_guardian_signature" boolean DEFAULT false NOT NULL,
	"condition_facts" text[],
	"step" "document_step",
	"paper_only" boolean DEFAULT false NOT NULL,
	"draft_content" jsonb NOT NULL,
	"draft_updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"draft_updated_by_id" text,
	"current_version_id" text
);--> statement-breakpoint
CREATE TABLE "conference_document_version" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"document_id" text NOT NULL,
	"number" integer NOT NULL,
	"title" text NOT NULL,
	"content" jsonb NOT NULL,
	"hash" text NOT NULL,
	"requires_resign" boolean NOT NULL,
	"needs_guardian_signature" boolean DEFAULT false NOT NULL,
	"referenced_version_ids" text[] DEFAULT '{}'::text[] NOT NULL,
	"published_by_id" text
);--> statement-breakpoint
CREATE TABLE "document_progress" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"participant_id" text NOT NULL,
	"document_id" text NOT NULL,
	"version_id" text NOT NULL,
	"answers" jsonb NOT NULL
);--> statement-breakpoint
CREATE TABLE "document_signature" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"participant_id" text NOT NULL,
	"document_id" text NOT NULL,
	"version_id" text NOT NULL,
	"via" "document_signature_via" NOT NULL,
	"answers" jsonb NOT NULL,
	"signer_name" text,
	"signature_file_id" text,
	"signed_at" timestamp(3) NOT NULL,
	"ip" text,
	"user_agent" text,
	"details_snapshot" jsonb NOT NULL,
	"pdf_file_id" text,
	"recorded_by_id" text,
	"invalidated_at" timestamp(3),
	"invalidated_reason" "document_invalidation",
	"invalidated_by_id" text,
	CONSTRAINT "document_signature_digital_signer" CHECK ("via" <> 'DIGITAL' or "signer_name" is not null),
	CONSTRAINT "document_signature_invalidation" CHECK (("invalidated_at" is null) = ("invalidated_reason" is null))
);--> statement-breakpoint
CREATE TABLE "document_signature_change" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"signature_id" text NOT NULL,
	"field_id" text NOT NULL,
	"before" jsonb,
	"after" jsonb,
	"reason" text NOT NULL,
	"changed_by_id" text
);--> statement-breakpoint
CREATE TABLE "document_signature_scan" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"signature_id" text NOT NULL,
	"scan_id" text NOT NULL
);--> statement-breakpoint
CREATE TABLE "document_template" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"title" text NOT NULL,
	"kind" "document_kind" NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"guardians_sign" boolean DEFAULT false NOT NULL,
	"content" jsonb NOT NULL,
	"updated_by_id" text
);--> statement-breakpoint
CREATE TABLE "guardian_sheet" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"participant_id" text NOT NULL,
	"guardian_names" text[] NOT NULL,
	"superseded_at" timestamp(3),
	"downloaded_at" timestamp(3),
	CONSTRAINT "guardian_sheet_guardian_count" CHECK (cardinality("guardian_names") between 1 and 2)
);--> statement-breakpoint
CREATE TABLE "guardian_sheet_reading" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"sheet_id" text NOT NULL,
	"document_id" text NOT NULL,
	"guardian_index" integer NOT NULL,
	"signed" "guardian_reading_value" NOT NULL,
	"place_date" "guardian_reading_value" NOT NULL,
	"source" "guardian_reading_source" NOT NULL,
	"scan_id" text,
	"read_by_id" text,
	CONSTRAINT "guardian_sheet_reading_guardian_index" CHECK ("guardian_index" in (0, 1))
);--> statement-breakpoint
CREATE TABLE "guardian_sheet_signature" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"sheet_id" text NOT NULL,
	"signature_id" text NOT NULL
);--> statement-breakpoint
CREATE TABLE "participant_document_review" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"participant_id" text NOT NULL,
	"document_id" text NOT NULL,
	"review" "document_review" NOT NULL,
	"reviewed_by_id" text
);--> statement-breakpoint
ALTER TABLE "conference" ADD COLUMN "age_of_majority" integer DEFAULT 18 NOT NULL;--> statement-breakpoint
ALTER TABLE "conference" RENAME COLUMN "unlock_postals" TO "unlock_documents";--> statement-breakpoint
CREATE INDEX "conference_document_conference_id_idx" ON "conference_document" ("conference_id","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "conference_document_step_key" ON "conference_document" ("conference_id","step") WHERE "step" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "conference_document_version_number_key" ON "conference_document_version" ("document_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX "document_progress_participant_document_key" ON "document_progress" ("participant_id","document_id");--> statement-breakpoint
CREATE UNIQUE INDEX "document_signature_valid_key" ON "document_signature" ("participant_id","document_id") WHERE "invalidated_at" is null;--> statement-breakpoint
CREATE INDEX "document_signature_document_id_idx" ON "document_signature" ("document_id");--> statement-breakpoint
CREATE INDEX "document_signature_change_signature_id_idx" ON "document_signature_change" ("signature_id");--> statement-breakpoint
CREATE UNIQUE INDEX "document_signature_scan_key" ON "document_signature_scan" ("signature_id","scan_id");--> statement-breakpoint
CREATE INDEX "document_signature_scan_scan_id_idx" ON "document_signature_scan" ("scan_id");--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_sheet_current_key" ON "guardian_sheet" ("participant_id") WHERE "superseded_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_sheet_reading_key" ON "guardian_sheet_reading" ("sheet_id","document_id","guardian_index");--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_sheet_signature_key" ON "guardian_sheet_signature" ("sheet_id","signature_id");--> statement-breakpoint
CREATE INDEX "guardian_sheet_signature_signature_id_idx" ON "guardian_sheet_signature" ("signature_id");--> statement-breakpoint
CREATE UNIQUE INDEX "participant_document_review_key" ON "participant_document_review" ("participant_id","document_id");--> statement-breakpoint
ALTER TABLE "conference_document" ADD CONSTRAINT "conference_document_conference_id_conference_id_fkey" FOREIGN KEY ("conference_id") REFERENCES "conference"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "conference_document" ADD CONSTRAINT "conference_document_template_id_document_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "document_template"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "conference_document" ADD CONSTRAINT "conference_document_draft_updated_by_id_user_id_fkey" FOREIGN KEY ("draft_updated_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "conference_document" ADD CONSTRAINT "conference_document_cobBRowQKMDH_fkey" FOREIGN KEY ("current_version_id") REFERENCES "conference_document_version"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "conference_document_version" ADD CONSTRAINT "conference_document_version_KFeVd8ERLjyY_fkey" FOREIGN KEY ("document_id") REFERENCES "conference_document"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "conference_document_version" ADD CONSTRAINT "conference_document_version_published_by_id_user_id_fkey" FOREIGN KEY ("published_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_progress" ADD CONSTRAINT "document_progress_participant_id_conference_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "conference_participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_progress" ADD CONSTRAINT "document_progress_document_id_conference_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "conference_document"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_progress" ADD CONSTRAINT "document_progress_yHjKNe5stFRy_fkey" FOREIGN KEY ("version_id") REFERENCES "conference_document_version"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_signature" ADD CONSTRAINT "document_signature_1FH5BYX8Bfzr_fkey" FOREIGN KEY ("participant_id") REFERENCES "conference_participant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_signature" ADD CONSTRAINT "document_signature_document_id_conference_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "conference_document"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_signature" ADD CONSTRAINT "document_signature_P9wReN3kmUdz_fkey" FOREIGN KEY ("version_id") REFERENCES "conference_document_version"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_signature" ADD CONSTRAINT "document_signature_signature_file_id_stored_file_id_fkey" FOREIGN KEY ("signature_file_id") REFERENCES "stored_file"("id") ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_signature" ADD CONSTRAINT "document_signature_pdf_file_id_stored_file_id_fkey" FOREIGN KEY ("pdf_file_id") REFERENCES "stored_file"("id") ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_signature" ADD CONSTRAINT "document_signature_recorded_by_id_user_id_fkey" FOREIGN KEY ("recorded_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_signature" ADD CONSTRAINT "document_signature_invalidated_by_id_user_id_fkey" FOREIGN KEY ("invalidated_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_signature_change" ADD CONSTRAINT "document_signature_change_vLxEWJLThqDF_fkey" FOREIGN KEY ("signature_id") REFERENCES "document_signature"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_signature_change" ADD CONSTRAINT "document_signature_change_changed_by_id_user_id_fkey" FOREIGN KEY ("changed_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_signature_scan" ADD CONSTRAINT "document_signature_scan_signature_id_document_signature_id_fkey" FOREIGN KEY ("signature_id") REFERENCES "document_signature"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_signature_scan" ADD CONSTRAINT "document_signature_scan_scan_id_postal_scan_id_fkey" FOREIGN KEY ("scan_id") REFERENCES "postal_scan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "document_template" ADD CONSTRAINT "document_template_updated_by_id_user_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "guardian_sheet" ADD CONSTRAINT "guardian_sheet_participant_id_conference_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "conference_participant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "guardian_sheet_reading" ADD CONSTRAINT "guardian_sheet_reading_sheet_id_guardian_sheet_id_fkey" FOREIGN KEY ("sheet_id") REFERENCES "guardian_sheet"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "guardian_sheet_reading" ADD CONSTRAINT "guardian_sheet_reading_document_id_conference_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "conference_document"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "guardian_sheet_reading" ADD CONSTRAINT "guardian_sheet_reading_scan_id_postal_scan_id_fkey" FOREIGN KEY ("scan_id") REFERENCES "postal_scan"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "guardian_sheet_reading" ADD CONSTRAINT "guardian_sheet_reading_read_by_id_user_id_fkey" FOREIGN KEY ("read_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "guardian_sheet_signature" ADD CONSTRAINT "guardian_sheet_signature_sheet_id_guardian_sheet_id_fkey" FOREIGN KEY ("sheet_id") REFERENCES "guardian_sheet"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "guardian_sheet_signature" ADD CONSTRAINT "guardian_sheet_signature_XgxTkd9sUWfE_fkey" FOREIGN KEY ("signature_id") REFERENCES "document_signature"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "participant_document_review" ADD CONSTRAINT "participant_document_review_wAOd7Nfvstgz_fkey" FOREIGN KEY ("participant_id") REFERENCES "conference_participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "participant_document_review" ADD CONSTRAINT "participant_document_review_g7OhwAtUNfnJ_fkey" FOREIGN KEY ("document_id") REFERENCES "conference_document"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "participant_document_review" ADD CONSTRAINT "participant_document_review_reviewed_by_id_user_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
-- Every row of a person's documents stays inside one conference (`assert_same_conference`, from
-- the `conference_anchor` migration): the person's participant row, the document, its version and
-- the scans all reach the same conference.
CREATE FUNCTION "conference_document_same_conference"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	PERFORM assert_same_conference(TG_TABLE_NAME, ARRAY[
		NEW.conference_id,
		(SELECT d.conference_id FROM conference_document_version v JOIN conference_document d ON d.id = v.document_id WHERE v.id = NEW.current_version_id)
	]);
	RETURN NULL;
END $$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "conference_document_same_conference" AFTER INSERT OR UPDATE ON "conference_document"
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "conference_document_same_conference"();--> statement-breakpoint
-- A signature or saved progress names a version of its own document.
CREATE FUNCTION "assert_version_of_document"(table_name text, version_id text, document_id text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
	IF NOT EXISTS (SELECT 1 FROM conference_document_version WHERE id = version_id AND conference_document_version.document_id = assert_version_of_document.document_id) THEN
		RAISE EXCEPTION 'version % is not a version of document % (%)', version_id, document_id, table_name
			USING ERRCODE = 'check_violation', CONSTRAINT = table_name || '_version_of_document';
	END IF;
END $$;--> statement-breakpoint
CREATE FUNCTION "document_signature_same_conference"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	PERFORM assert_same_conference(TG_TABLE_NAME, ARRAY[
		(SELECT conference_id FROM conference_participant WHERE id = NEW.participant_id),
		(SELECT conference_id FROM conference_document WHERE id = NEW.document_id)
	]);
	PERFORM assert_version_of_document(TG_TABLE_NAME, NEW.version_id, NEW.document_id);
	RETURN NULL;
END $$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "document_signature_same_conference" AFTER INSERT OR UPDATE ON "document_signature"
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "document_signature_same_conference"();--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "document_progress_same_conference" AFTER INSERT OR UPDATE ON "document_progress"
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "document_signature_same_conference"();--> statement-breakpoint
CREATE FUNCTION "participant_document_review_same_conference"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	PERFORM assert_same_conference(TG_TABLE_NAME, ARRAY[
		(SELECT conference_id FROM conference_participant WHERE id = NEW.participant_id),
		(SELECT conference_id FROM conference_document WHERE id = NEW.document_id)
	]);
	RETURN NULL;
END $$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "participant_document_review_same_conference" AFTER INSERT OR UPDATE ON "participant_document_review"
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "participant_document_review_same_conference"();--> statement-breakpoint
CREATE FUNCTION "document_signature_scan_same_conference"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	PERFORM assert_same_conference(TG_TABLE_NAME, ARRAY[
		(SELECT p.conference_id FROM document_signature s JOIN conference_participant p ON p.id = s.participant_id WHERE s.id = NEW.signature_id),
		(SELECT p.conference_id FROM postal_scan x JOIN conference_participant p ON p.id = x.conference_participant_id WHERE x.id = NEW.scan_id)
	]);
	RETURN NULL;
END $$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "document_signature_scan_same_conference" AFTER INSERT OR UPDATE ON "document_signature_scan"
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "document_signature_scan_same_conference"();--> statement-breakpoint
CREATE FUNCTION "guardian_sheet_signature_same_conference"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	PERFORM assert_same_conference(TG_TABLE_NAME, ARRAY[
		(SELECT p.conference_id FROM guardian_sheet g JOIN conference_participant p ON p.id = g.participant_id WHERE g.id = NEW.sheet_id),
		(SELECT p.conference_id FROM document_signature s JOIN conference_participant p ON p.id = s.participant_id WHERE s.id = NEW.signature_id)
	]);
	RETURN NULL;
END $$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "guardian_sheet_signature_same_conference" AFTER INSERT OR UPDATE ON "guardian_sheet_signature"
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "guardian_sheet_signature_same_conference"();--> statement-breakpoint
CREATE FUNCTION "guardian_sheet_reading_same_conference"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	PERFORM assert_same_conference(TG_TABLE_NAME, ARRAY[
		(SELECT p.conference_id FROM guardian_sheet g JOIN conference_participant p ON p.id = g.participant_id WHERE g.id = NEW.sheet_id),
		(SELECT conference_id FROM conference_document WHERE id = NEW.document_id),
		(SELECT p.conference_id FROM postal_scan x JOIN conference_participant p ON p.id = x.conference_participant_id WHERE x.id = NEW.scan_id)
	]);
	RETURN NULL;
END $$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "guardian_sheet_reading_same_conference" AFTER INSERT OR UPDATE ON "guardian_sheet_reading"
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "guardian_sheet_reading_same_conference"();--> statement-breakpoint
CREATE TRIGGER "conference_document_conference_id_immutable" BEFORE UPDATE OF "conference_id" ON "conference_document"
	FOR EACH ROW EXECUTE FUNCTION conference_id_is_immutable();--> statement-breakpoint
-- The statistics' participant status reads the paper statuses dropped below; it is rebuilt at the
-- end, reading the application documents.
DROP MATERIALIZED VIEW "statistics_participant_status"--> statement-breakpoint
-- The fixed steps of the participants' flow are rows of every conference's document list
-- (`#lib/documents/steps`, STEP_DEFAULTS): never removed, unpublished, with an empty intro text.
INSERT INTO "conference_document" ("id", "conference_id", "title", "kind", "audience", "sort_order", "step", "draft_content")
SELECT gen_random_uuid()::text, c."id", s."title", 'REFERENCE'::document_kind, '{}'::document_participation[], s."sort_order", s."step"::document_step, '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb
FROM "conference" c
CROSS JOIN (VALUES
	('INFO', 'Worum es geht', -3),
	('DETAILS', 'Deine Angaben', -2),
	('AGE', 'Volljährigkeit', -1),
	('GUARDIAN_SHEET', 'Erziehungsberechtigte', 10000),
	('GUARDIAN_POST', 'Dokument abschicken', 10001),
	('DONE', 'Alles unterschrieben', 10002)
) AS s ("step", "title", "sort_order")--> statement-breakpoint
-- The paper registration's recorded values become answers of the paper-only record document
-- "Papieranmeldung (bisher)" (`seed-data/paperRecord.ts`; content checked by the app's schema, hash
-- by `versionHash`), which every conference with recorded values gets and which asks every part:
-- their three statuses (where any was not pending), their photo status and what was read off their
-- scans. Whoever's paper registration was complete, as main's statistics counted it (contract and
-- media consent done, the guardians' consent too below the age of majority), holds a PAPER
-- signature of it; everyone else has the values as saved answers, and the team's problem mark where
-- main counted a problem. It reads the columns dropped below, so it runs before them.
CREATE TEMPORARY TABLE "paper_record_answers" AS
WITH "agreement_option" ("field", "state", "field_id", "option_id") AS (
	VALUES
		('termsAccepted', 'yes', 'd0c20010-0000-4000-8000-000000000000', 'd0c30100-0000-4000-8000-000000000000'),
		('termsAccepted', 'no', 'd0c20010-0000-4000-8000-000000000000', 'd0c30101-0000-4000-8000-000000000000'),
		('termsAccepted', 'unclear', 'd0c20010-0000-4000-8000-000000000000', 'd0c30102-0000-4000-8000-000000000000'),
		('termsPlaceDate', 'yes', 'd0c20011-0000-4000-8000-000000000000', 'd0c30110-0000-4000-8000-000000000000'),
		('termsPlaceDate', 'no', 'd0c20011-0000-4000-8000-000000000000', 'd0c30111-0000-4000-8000-000000000000'),
		('termsPlaceDate', 'unclear', 'd0c20011-0000-4000-8000-000000000000', 'd0c30112-0000-4000-8000-000000000000'),
		('termsSignature', 'yes', 'd0c20012-0000-4000-8000-000000000000', 'd0c30120-0000-4000-8000-000000000000'),
		('termsSignature', 'no', 'd0c20012-0000-4000-8000-000000000000', 'd0c30121-0000-4000-8000-000000000000'),
		('termsSignature', 'unclear', 'd0c20012-0000-4000-8000-000000000000', 'd0c30122-0000-4000-8000-000000000000'),
		('guardianPlaceDate', 'yes', 'd0c20013-0000-4000-8000-000000000000', 'd0c30130-0000-4000-8000-000000000000'),
		('guardianPlaceDate', 'no', 'd0c20013-0000-4000-8000-000000000000', 'd0c30131-0000-4000-8000-000000000000'),
		('guardianPlaceDate', 'unclear', 'd0c20013-0000-4000-8000-000000000000', 'd0c30132-0000-4000-8000-000000000000'),
		('guardian1Name', 'yes', 'd0c20014-0000-4000-8000-000000000000', 'd0c30140-0000-4000-8000-000000000000'),
		('guardian1Name', 'no', 'd0c20014-0000-4000-8000-000000000000', 'd0c30141-0000-4000-8000-000000000000'),
		('guardian1Name', 'unclear', 'd0c20014-0000-4000-8000-000000000000', 'd0c30142-0000-4000-8000-000000000000'),
		('guardian2Name', 'yes', 'd0c20015-0000-4000-8000-000000000000', 'd0c30150-0000-4000-8000-000000000000'),
		('guardian2Name', 'no', 'd0c20015-0000-4000-8000-000000000000', 'd0c30151-0000-4000-8000-000000000000'),
		('guardian2Name', 'unclear', 'd0c20015-0000-4000-8000-000000000000', 'd0c30152-0000-4000-8000-000000000000'),
		('guardian1Signature', 'yes', 'd0c20016-0000-4000-8000-000000000000', 'd0c30160-0000-4000-8000-000000000000'),
		('guardian1Signature', 'no', 'd0c20016-0000-4000-8000-000000000000', 'd0c30161-0000-4000-8000-000000000000'),
		('guardian1Signature', 'unclear', 'd0c20016-0000-4000-8000-000000000000', 'd0c30162-0000-4000-8000-000000000000'),
		('guardian2Signature', 'yes', 'd0c20017-0000-4000-8000-000000000000', 'd0c30170-0000-4000-8000-000000000000'),
		('guardian2Signature', 'no', 'd0c20017-0000-4000-8000-000000000000', 'd0c30171-0000-4000-8000-000000000000'),
		('guardian2Signature', 'unclear', 'd0c20017-0000-4000-8000-000000000000', 'd0c30172-0000-4000-8000-000000000000'),
		('mediaPhoto', 'yes', 'd0c20018-0000-4000-8000-000000000000', 'd0c30180-0000-4000-8000-000000000000'),
		('mediaPhoto', 'no', 'd0c20018-0000-4000-8000-000000000000', 'd0c30181-0000-4000-8000-000000000000'),
		('mediaPhoto', 'unclear', 'd0c20018-0000-4000-8000-000000000000', 'd0c30182-0000-4000-8000-000000000000'),
		('mediaVideo', 'yes', 'd0c20019-0000-4000-8000-000000000000', 'd0c30190-0000-4000-8000-000000000000'),
		('mediaVideo', 'no', 'd0c20019-0000-4000-8000-000000000000', 'd0c30191-0000-4000-8000-000000000000'),
		('mediaVideo', 'unclear', 'd0c20019-0000-4000-8000-000000000000', 'd0c30192-0000-4000-8000-000000000000'),
		('mediaByDmun', 'yes', 'd0c2001a-0000-4000-8000-000000000000', 'd0c301a0-0000-4000-8000-000000000000'),
		('mediaByDmun', 'no', 'd0c2001a-0000-4000-8000-000000000000', 'd0c301a1-0000-4000-8000-000000000000'),
		('mediaByDmun', 'unclear', 'd0c2001a-0000-4000-8000-000000000000', 'd0c301a2-0000-4000-8000-000000000000'),
		('mediaByOthers', 'yes', 'd0c2001b-0000-4000-8000-000000000000', 'd0c301b0-0000-4000-8000-000000000000'),
		('mediaByOthers', 'no', 'd0c2001b-0000-4000-8000-000000000000', 'd0c301b1-0000-4000-8000-000000000000'),
		('mediaByOthers', 'unclear', 'd0c2001b-0000-4000-8000-000000000000', 'd0c301b2-0000-4000-8000-000000000000'),
		('mediaInternal', 'yes', 'd0c2001c-0000-4000-8000-000000000000', 'd0c301c0-0000-4000-8000-000000000000'),
		('mediaInternal', 'no', 'd0c2001c-0000-4000-8000-000000000000', 'd0c301c1-0000-4000-8000-000000000000'),
		('mediaInternal', 'unclear', 'd0c2001c-0000-4000-8000-000000000000', 'd0c301c2-0000-4000-8000-000000000000'),
		('mediaDocumentation', 'yes', 'd0c2001d-0000-4000-8000-000000000000', 'd0c301d0-0000-4000-8000-000000000000'),
		('mediaDocumentation', 'no', 'd0c2001d-0000-4000-8000-000000000000', 'd0c301d1-0000-4000-8000-000000000000'),
		('mediaDocumentation', 'unclear', 'd0c2001d-0000-4000-8000-000000000000', 'd0c301d2-0000-4000-8000-000000000000'),
		('mediaPapers', 'yes', 'd0c2001e-0000-4000-8000-000000000000', 'd0c301e0-0000-4000-8000-000000000000'),
		('mediaPapers', 'no', 'd0c2001e-0000-4000-8000-000000000000', 'd0c301e1-0000-4000-8000-000000000000'),
		('mediaPapers', 'unclear', 'd0c2001e-0000-4000-8000-000000000000', 'd0c301e2-0000-4000-8000-000000000000'),
		('mediaPress', 'yes', 'd0c2001f-0000-4000-8000-000000000000', 'd0c301f0-0000-4000-8000-000000000000'),
		('mediaPress', 'no', 'd0c2001f-0000-4000-8000-000000000000', 'd0c301f1-0000-4000-8000-000000000000'),
		('mediaPress', 'unclear', 'd0c2001f-0000-4000-8000-000000000000', 'd0c301f2-0000-4000-8000-000000000000'),
		('mediaWebsite', 'yes', 'd0c20020-0000-4000-8000-000000000000', 'd0c30200-0000-4000-8000-000000000000'),
		('mediaWebsite', 'no', 'd0c20020-0000-4000-8000-000000000000', 'd0c30201-0000-4000-8000-000000000000'),
		('mediaWebsite', 'unclear', 'd0c20020-0000-4000-8000-000000000000', 'd0c30202-0000-4000-8000-000000000000'),
		('mediaSocial', 'yes', 'd0c20021-0000-4000-8000-000000000000', 'd0c30210-0000-4000-8000-000000000000'),
		('mediaSocial', 'no', 'd0c20021-0000-4000-8000-000000000000', 'd0c30211-0000-4000-8000-000000000000'),
		('mediaSocial', 'unclear', 'd0c20021-0000-4000-8000-000000000000', 'd0c30212-0000-4000-8000-000000000000'),
		('mediaSearch', 'yes', 'd0c20022-0000-4000-8000-000000000000', 'd0c30220-0000-4000-8000-000000000000'),
		('mediaSearch', 'no', 'd0c20022-0000-4000-8000-000000000000', 'd0c30221-0000-4000-8000-000000000000'),
		('mediaSearch', 'unclear', 'd0c20022-0000-4000-8000-000000000000', 'd0c30222-0000-4000-8000-000000000000'),
		('mediaAdvertising', 'yes', 'd0c20023-0000-4000-8000-000000000000', 'd0c30230-0000-4000-8000-000000000000'),
		('mediaAdvertising', 'no', 'd0c20023-0000-4000-8000-000000000000', 'd0c30231-0000-4000-8000-000000000000'),
		('mediaAdvertising', 'unclear', 'd0c20023-0000-4000-8000-000000000000', 'd0c30232-0000-4000-8000-000000000000'),
		('mediaPlaceDate', 'yes', 'd0c20024-0000-4000-8000-000000000000', 'd0c30240-0000-4000-8000-000000000000'),
		('mediaPlaceDate', 'no', 'd0c20024-0000-4000-8000-000000000000', 'd0c30241-0000-4000-8000-000000000000'),
		('mediaPlaceDate', 'unclear', 'd0c20024-0000-4000-8000-000000000000', 'd0c30242-0000-4000-8000-000000000000'),
		('mediaSignature', 'yes', 'd0c20025-0000-4000-8000-000000000000', 'd0c30250-0000-4000-8000-000000000000'),
		('mediaSignature', 'no', 'd0c20025-0000-4000-8000-000000000000', 'd0c30251-0000-4000-8000-000000000000'),
		('mediaSignature', 'unclear', 'd0c20025-0000-4000-8000-000000000000', 'd0c30252-0000-4000-8000-000000000000'),
		('mediaGuardian1Name', 'yes', 'd0c20026-0000-4000-8000-000000000000', 'd0c30260-0000-4000-8000-000000000000'),
		('mediaGuardian1Name', 'no', 'd0c20026-0000-4000-8000-000000000000', 'd0c30261-0000-4000-8000-000000000000'),
		('mediaGuardian1Name', 'unclear', 'd0c20026-0000-4000-8000-000000000000', 'd0c30262-0000-4000-8000-000000000000'),
		('mediaGuardian2Name', 'yes', 'd0c20027-0000-4000-8000-000000000000', 'd0c30270-0000-4000-8000-000000000000'),
		('mediaGuardian2Name', 'no', 'd0c20027-0000-4000-8000-000000000000', 'd0c30271-0000-4000-8000-000000000000'),
		('mediaGuardian2Name', 'unclear', 'd0c20027-0000-4000-8000-000000000000', 'd0c30272-0000-4000-8000-000000000000'),
		('mediaGuardianPlaceDate', 'yes', 'd0c20028-0000-4000-8000-000000000000', 'd0c30280-0000-4000-8000-000000000000'),
		('mediaGuardianPlaceDate', 'no', 'd0c20028-0000-4000-8000-000000000000', 'd0c30281-0000-4000-8000-000000000000'),
		('mediaGuardianPlaceDate', 'unclear', 'd0c20028-0000-4000-8000-000000000000', 'd0c30282-0000-4000-8000-000000000000'),
		('mediaGuardian1Signature', 'yes', 'd0c20029-0000-4000-8000-000000000000', 'd0c30290-0000-4000-8000-000000000000'),
		('mediaGuardian1Signature', 'no', 'd0c20029-0000-4000-8000-000000000000', 'd0c30291-0000-4000-8000-000000000000'),
		('mediaGuardian1Signature', 'unclear', 'd0c20029-0000-4000-8000-000000000000', 'd0c30292-0000-4000-8000-000000000000'),
		('mediaGuardian2Signature', 'yes', 'd0c2002a-0000-4000-8000-000000000000', 'd0c302a0-0000-4000-8000-000000000000'),
		('mediaGuardian2Signature', 'no', 'd0c2002a-0000-4000-8000-000000000000', 'd0c302a1-0000-4000-8000-000000000000'),
		('mediaGuardian2Signature', 'unclear', 'd0c2002a-0000-4000-8000-000000000000', 'd0c302a2-0000-4000-8000-000000000000')
),
"from_agreements" AS (
	SELECT d."conference_participant_id", jsonb_object_agg(o."field_id", o."option_id") AS "answers"
	FROM "agreement_detail" d
	JOIN "agreement_option" o ON o."field" = d."field"::text AND o."state" = d."state"::text
	GROUP BY d."conference_participant_id"
),
"from_statuses" AS (
	SELECT cp."id" AS "conference_participant_id", jsonb_strip_nulls(jsonb_build_object(
		'd0c20001-0000-4000-8000-000000000000', CASE cp."terms_and_conditions"::text WHEN 'DONE' THEN 'd0c30010-0000-4000-8000-000000000000' WHEN 'PROBLEM' THEN 'd0c30011-0000-4000-8000-000000000000' WHEN 'PENDING' THEN 'd0c30012-0000-4000-8000-000000000000' WHEN 'NEEDS_HUMAN_REVIEW' THEN 'd0c30013-0000-4000-8000-000000000000' END,
		'd0c20002-0000-4000-8000-000000000000', CASE cp."guardian_consent"::text WHEN 'DONE' THEN 'd0c30020-0000-4000-8000-000000000000' WHEN 'PROBLEM' THEN 'd0c30021-0000-4000-8000-000000000000' WHEN 'PENDING' THEN 'd0c30022-0000-4000-8000-000000000000' WHEN 'NEEDS_HUMAN_REVIEW' THEN 'd0c30023-0000-4000-8000-000000000000' END,
		'd0c20003-0000-4000-8000-000000000000', CASE cp."media_consent"::text WHEN 'DONE' THEN 'd0c30030-0000-4000-8000-000000000000' WHEN 'PROBLEM' THEN 'd0c30031-0000-4000-8000-000000000000' WHEN 'PENDING' THEN 'd0c30032-0000-4000-8000-000000000000' WHEN 'NEEDS_HUMAN_REVIEW' THEN 'd0c30033-0000-4000-8000-000000000000' END
	)) AS "answers"
	FROM "conference_participant" cp
	WHERE cp."terms_and_conditions" <> 'PENDING' OR cp."guardian_consent" <> 'PENDING' OR cp."media_consent" <> 'PENDING'
),
"from_photo" AS (
	SELECT cp."id" AS "conference_participant_id", jsonb_build_object(
		'd0c20004-0000-4000-8000-000000000000', CASE cp."media_consent_status"::text WHEN 'NOT_SET' THEN 'd0c30040-0000-4000-8000-000000000000' WHEN 'NOT_ALLOWED' THEN 'd0c30041-0000-4000-8000-000000000000' WHEN 'PARTIALLY_ALLOWED' THEN 'd0c30042-0000-4000-8000-000000000000' WHEN 'ALLOWED_ALL' THEN 'd0c30043-0000-4000-8000-000000000000' END
	) AS "answers"
	FROM "conference_participant" cp
	WHERE cp."media_consent_status" <> 'NOT_SET'
),
"judged" AS (
	SELECT cp.*, COALESCE(date_part('year', age(c."start_conference"::date, u."birthday"::date)) >= c."age_of_majority", false) AS "of_age"
	FROM "conference_participant" cp
	JOIN "conference" c ON c."id" = cp."conference_id"
	JOIN "user" u ON u."id" = cp."user_id"
)
SELECT j."id" AS "participant_id", j."conference_id", j."postal_arrived_at",
	COALESCE(s."answers", '{}'::jsonb) || COALESCE(p."answers", '{}'::jsonb) || COALESCE(a."answers", '{}'::jsonb) AS "answers",
	NOT j."of_age" AS "minor",
	COALESCE(j."terms_and_conditions" = 'DONE' AND (j."of_age" OR j."guardian_consent" = 'DONE') AND j."media_consent" = 'DONE', false) AS "complete",
	COALESCE(j."terms_and_conditions" = 'PROBLEM' OR (NOT j."of_age" AND j."guardian_consent" = 'PROBLEM') OR j."media_consent" = 'PROBLEM', false) AS "problem"
FROM "judged" j
LEFT JOIN "from_statuses" s ON s."conference_participant_id" = j."id"
LEFT JOIN "from_photo" p ON p."conference_participant_id" = j."id"
LEFT JOIN "from_agreements" a ON a."conference_participant_id" = j."id"
WHERE COALESCE(s."answers", '{}'::jsonb) || COALESCE(p."answers", '{}'::jsonb) || COALESCE(a."answers", '{}'::jsonb) <> '{}'::jsonb--> statement-breakpoint
INSERT INTO "conference_document" ("id", "conference_id", "title", "kind", "audience", "paper_only", "sort_order", "draft_content")
SELECT DISTINCT md5('paper-record-document:' || "conference_id")::uuid::text, "conference_id", 'Papieranmeldung (bisher)', 'SIGNED'::document_kind, '{DELEGATE,SINGLE,SUPERVISOR}'::document_participation[], true, 1000, '{"content":[{"content":[{"text":"Was DELEGATOR zur Anmeldung auf Papier festgehalten hat, bevor die Anmeldeunterlagen in die App kamen. In der App unterschreibt es niemand: Wessen Anmeldung auf Papier vollständig war, hat eine Unterschrift „auf Papier“, deren Antworten diese Werte sind; bei allen anderen sind die Werte gespeichert, bis das Team die Unterschrift auf Papier einträgt. Felder ohne Antwort waren nicht festgehalten.","type":"text"}],"type":"paragraph"},{"attrs":{"level":2},"content":[{"text":"Status","type":"text"}],"type":"heading"},{"attrs":{"fieldId":"d0c20001-0000-4000-8000-000000000000","fieldType":"choice","label":"Vertrag","multiple":false,"options":[{"label":"Erledigt","optionId":"d0c30010-0000-4000-8000-000000000000"},{"label":"Problem","optionId":"d0c30011-0000-4000-8000-000000000000"},{"label":"Ausstehend","optionId":"d0c30012-0000-4000-8000-000000000000"},{"label":"Zu prüfen","optionId":"d0c30013-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20002-0000-4000-8000-000000000000","fieldType":"choice","label":"Einwilligung der Erziehungsberechtigten","multiple":false,"options":[{"label":"Erledigt","optionId":"d0c30020-0000-4000-8000-000000000000"},{"label":"Problem","optionId":"d0c30021-0000-4000-8000-000000000000"},{"label":"Ausstehend","optionId":"d0c30022-0000-4000-8000-000000000000"},{"label":"Zu prüfen","optionId":"d0c30023-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20003-0000-4000-8000-000000000000","fieldType":"choice","label":"Einwilligung zur Bildnutzung","multiple":false,"options":[{"label":"Erledigt","optionId":"d0c30030-0000-4000-8000-000000000000"},{"label":"Problem","optionId":"d0c30031-0000-4000-8000-000000000000"},{"label":"Ausstehend","optionId":"d0c30032-0000-4000-8000-000000000000"},{"label":"Zu prüfen","optionId":"d0c30033-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20004-0000-4000-8000-000000000000","fieldType":"choice","label":"Fotostatus","multiple":false,"options":[{"label":"Noch nicht festgelegt","optionId":"d0c30040-0000-4000-8000-000000000000"},{"label":"Keine Fotos erlaubt","optionId":"d0c30041-0000-4000-8000-000000000000"},{"label":"Teilweise erlaubt","optionId":"d0c30042-0000-4000-8000-000000000000"},{"label":"Fotos uneingeschränkt erlaubt","optionId":"d0c30043-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"level":2},"content":[{"text":"Vom Scan gelesen","type":"text"}],"type":"heading"},{"attrs":{"fieldId":"d0c20010-0000-4000-8000-000000000000","fieldType":"choice","label":"Vertrag: Bedingungen akzeptiert","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30100-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30101-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30102-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20011-0000-4000-8000-000000000000","fieldType":"choice","label":"Vertrag: Ort und Datum","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30110-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30111-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30112-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20012-0000-4000-8000-000000000000","fieldType":"choice","label":"Vertrag: Unterschrift","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30120-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30121-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30122-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20013-0000-4000-8000-000000000000","fieldType":"choice","label":"Vertrag, Erziehungsberechtigte: Ort und Datum","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30130-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30131-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30132-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20014-0000-4000-8000-000000000000","fieldType":"choice","label":"Vertrag, erste*r Erziehungsberechtigte*r: Name","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30140-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30141-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30142-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20015-0000-4000-8000-000000000000","fieldType":"choice","label":"Vertrag, zweite*r Erziehungsberechtigte*r: Name","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30150-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30151-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30152-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20016-0000-4000-8000-000000000000","fieldType":"choice","label":"Vertrag, erste*r Erziehungsberechtigte*r: Unterschrift","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30160-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30161-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30162-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20017-0000-4000-8000-000000000000","fieldType":"choice","label":"Vertrag, zweite*r Erziehungsberechtigte*r: Unterschrift","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30170-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30171-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30172-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20018-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: als Foto","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30180-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30181-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30182-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20019-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: als Video","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30190-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30191-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30192-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c2001a-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: von DMUN erstellt","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c301a0-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c301a1-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c301a2-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c2001b-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: von Teilnehmenden erstellt","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c301b0-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c301b1-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c301b2-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c2001c-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: interne Kommunikation","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c301c0-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c301c1-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c301c2-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c2001d-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: Dokumentation der Teilnahme","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c301d0-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c301d1-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c301d2-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c2001e-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: Papiere, Berichte und Dokumentation","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c301e0-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c301e1-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c301e2-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c2001f-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: Konferenzpresse","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c301f0-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c301f1-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c301f2-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20020-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: Internetseiten und Online-Galerie","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30200-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30201-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30202-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20021-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: soziale Netzwerke","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30210-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30211-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30212-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20022-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: Suchmaschinen","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30220-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30221-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30222-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20023-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: Werbung und Berichterstattung","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30230-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30231-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30232-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20024-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: Ort und Datum","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30240-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30241-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30242-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20025-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung: Unterschrift","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30250-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30251-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30252-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20026-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung, erste*r Erziehungsberechtigte*r: Name","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30260-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30261-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30262-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20027-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung, zweite*r Erziehungsberechtigte*r: Name","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30270-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30271-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30272-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20028-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung, Erziehungsberechtigte: Ort und Datum","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30280-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30281-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30282-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c20029-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung, erste*r Erziehungsberechtigte*r: Unterschrift","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c30290-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c30291-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c30292-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"},{"attrs":{"fieldId":"d0c2002a-0000-4000-8000-000000000000","fieldType":"choice","label":"Bildnutzung, zweite*r Erziehungsberechtigte*r: Unterschrift","multiple":false,"options":[{"label":"Angekreuzt oder ausgefüllt","optionId":"d0c302a0-0000-4000-8000-000000000000"},{"label":"Leer","optionId":"d0c302a1-0000-4000-8000-000000000000"},{"label":"Nicht sicher lesbar","optionId":"d0c302a2-0000-4000-8000-000000000000"}],"required":false},"type":"documentField"}],"type":"doc"}'::jsonb
FROM "paper_record_answers"--> statement-breakpoint
INSERT INTO "conference_document_version" ("id", "document_id", "number", "title", "content", "hash", "requires_resign")
SELECT md5('paper-record-version:' || d."conference_id")::uuid::text, d."id", 1, d."title", d."draft_content", 'cb9ad1e09bcf1ae398f8af45c26faeaf6ce5c78bb0a63842489cf97363460bba', false
FROM "conference_document" d
WHERE d."paper_only"--> statement-breakpoint
UPDATE "conference_document" d SET "current_version_id" = md5('paper-record-version:' || d."conference_id")::uuid::text
WHERE d."paper_only"--> statement-breakpoint
INSERT INTO "document_signature" ("id", "participant_id", "document_id", "version_id", "via", "answers", "signed_at", "details_snapshot")
SELECT gen_random_uuid()::text, r."participant_id", md5('paper-record-document:' || r."conference_id")::uuid::text,
	md5('paper-record-version:' || r."conference_id")::uuid::text, 'PAPER'::document_signature_via, r."answers",
	COALESCE(r."postal_arrived_at", now()), jsonb_build_object('placeholders', '{}'::jsonb, 'minor', r."minor")
FROM "paper_record_answers" r
WHERE r."complete"--> statement-breakpoint
INSERT INTO "document_progress" ("id", "participant_id", "document_id", "version_id", "answers")
SELECT gen_random_uuid()::text, r."participant_id", md5('paper-record-document:' || r."conference_id")::uuid::text,
	md5('paper-record-version:' || r."conference_id")::uuid::text, r."answers"
FROM "paper_record_answers" r
WHERE NOT r."complete"--> statement-breakpoint
INSERT INTO "participant_document_review" ("id", "participant_id", "document_id", "review")
SELECT gen_random_uuid()::text, r."participant_id", md5('paper-record-document:' || r."conference_id")::uuid::text, 'PROBLEM'::document_review
FROM "paper_record_answers" r
WHERE r."problem" AND NOT r."complete"--> statement-breakpoint
DROP TABLE "paper_record_answers"--> statement-breakpoint
-- The paper forms' layouts went with them: only the certificate's stays (`LAYOUT_DOCUMENTS`).
UPDATE "conference" SET "document_layouts" = "document_layouts" - 'contract' - 'guardianConsent' - 'mediaConsent'
	WHERE jsonb_typeof("document_layouts") = 'object';--> statement-breakpoint
-- The rows above are checked now (the deferred `…_same_conference` triggers): Postgres alters no
-- table with trigger events pending, and drizzle runs every pending migration in one transaction.
SET CONSTRAINTS ALL IMMEDIATE--> statement-breakpoint
ALTER TABLE "conference" DROP CONSTRAINT "conference_guardian_consent_file_id_stored_file_id_fkey";--> statement-breakpoint
ALTER TABLE "conference" DROP CONSTRAINT "conference_media_consent_file_id_stored_file_id_fkey";--> statement-breakpoint
ALTER TABLE "conference" DROP CONSTRAINT "conference_terms_and_conditions_file_id_stored_file_id_fkey";--> statement-breakpoint
ALTER TABLE "conference" DROP CONSTRAINT "conference_contract_file_id_stored_file_id_fkey";--> statement-breakpoint
DROP TABLE "agreement_detail";--> statement-breakpoint
ALTER TABLE "conference" DROP COLUMN "guardian_consent_file_id";--> statement-breakpoint
ALTER TABLE "conference" DROP COLUMN "media_consent_file_id";--> statement-breakpoint
ALTER TABLE "conference" DROP COLUMN "terms_and_conditions_file_id";--> statement-breakpoint
ALTER TABLE "conference" DROP COLUMN "contract_file_id";--> statement-breakpoint
ALTER TABLE "conference_participant" DROP COLUMN "guardian_consent";--> statement-breakpoint
ALTER TABLE "conference_participant" DROP COLUMN "media_consent";--> statement-breakpoint
ALTER TABLE "conference_participant" DROP COLUMN "terms_and_conditions";--> statement-breakpoint
ALTER TABLE "conference_participant" DROP COLUMN "media_consent_status";--> statement-breakpoint
DROP TYPE "media_consent_status";--> statement-breakpoint
DROP TYPE "agreement_field";--> statement-breakpoint
DROP TYPE "agreement_source";--> statement-breakpoint
DROP TYPE "agreement_state";--> statement-breakpoint
-- The statistics' participant status, its documents part the application documents' summary
-- (`documentsStatusSql`, the same SQL: `documentStatusSql.test.ts` keeps the two alike): done when complete, a problem when the team marked one. A person is a
-- minor below the conference's age of majority, or without a birthday.
CREATE MATERIALIZED VIEW "statistics_participant_status" AS
WITH expected AS (
	SELECT
		conference_id,
		user_id,
		(array_agg(CASE kind
			WHEN 'DELEGATION_MEMBER' THEN 'DELEGATE'
			WHEN 'SINGLE_PARTICIPANT' THEN 'SINGLE'
			ELSE 'SUPERVISOR' END))[1] AS participation
	FROM statistics_participation
	WHERE (kind IN ('DELEGATION_MEMBER', 'SINGLE_PARTICIPANT') AND has_role)
		OR (kind = 'SUPERVISOR' AND attends)
	GROUP BY conference_id, user_id
),
statuses AS (
	SELECT
		coalesce(s.conference_id, e.conference_id) AS conference_id,
		coalesce(s.user_id, e.user_id) AS user_id,
		e.user_id IS NOT NULL AS expected,
		s.id IS NOT NULL AS has_status,
		s.id AS participant_id,
		e.participation,
		s.payment_status,
		coalesce(s.did_attend, false) AS did_attend
	FROM conference_participant s
	FULL JOIN expected e ON e.conference_id = s.conference_id AND e.user_id = s.user_id
),
judged AS (
	SELECT
		ps.*,
		(select coalesce(
			(array_agg(x.st order by array_position(array['PROBLEM', 'RESIGN', 'IN_PROGRESS', 'OPEN', 'AWAITING_GUARDIAN', 'COMPLETE'], x.st)))[1],
			'NOT_REQUIRED')
			from (
				select case
					when r.review = 'PROBLEM' then 'PROBLEM'
					when exists (select 1 from document_signature ds
						where ds.participant_id = ps.participant_id and ds.document_id = doc.id and ds.invalidated_at is null)
					then (case
						when doc.needs_guardian_signature and (u.birthday is null or date_part('year', age(conf.start_conference::date, u.birthday::date)) < conf.age_of_majority)
							and not exists (
								select 1 from guardian_sheet gs
								join guardian_sheet_signature gss on gss.sheet_id = gs.id
								join document_signature gds on gds.id = gss.signature_id and gds.document_id = doc.id
								where gs.participant_id = ps.participant_id and gs.superseded_at is null
									and (select count(distinct gr.guardian_index) from guardian_sheet_reading gr
										where gr.sheet_id = gs.id and gr.document_id = doc.id and gr.signed = 'YES')
										>= cardinality(gs.guardian_names))
						then 'AWAITING_GUARDIAN' else 'COMPLETE' end)
					when exists (select 1 from document_signature ds
						where ds.participant_id = ps.participant_id and ds.document_id = doc.id
					and ds.invalidated_reason is distinct from 'RESET') then 'RESIGN'
					when exists (select 1 from document_progress dp
						where dp.participant_id = ps.participant_id and dp.document_id = doc.id) then 'IN_PROGRESS'
					else 'OPEN' end as st
				from conference_document doc
				left join participant_document_review r
					on r.participant_id = ps.participant_id and r.document_id = doc.id
				where ps.participant_id is not null and doc.conference_id = ps.conference_id
					and doc.kind = 'SIGNED' and doc.current_version_id is not null
					and (ps.participation)::document_participation = any(doc.audience)
					and (doc.condition_facts is null
						or ((ps.participation)::text || ':' || coalesce(((u.birthday is null or date_part('year', age(conf.start_conference::date, u.birthday::date)) < conf.age_of_majority))::text, 'true')) = any(doc.condition_facts)
						or (((u.birthday is null or date_part('year', age(conf.start_conference::date, u.birthday::date)) < conf.age_of_majority)) is null and ((ps.participation)::text || ':false') = any(doc.condition_facts)))
			) x) AS documents_status
	FROM statuses ps
	JOIN conference conf ON conf.id = ps.conference_id
	JOIN "user" u ON u.id = ps.user_id
)
SELECT
	conference_id,
	expected,
	has_status,
	payment_status,
	documents_status = 'COMPLETE' AS documents_done,
	documents_status = 'PROBLEM' AS documents_problem,
	did_attend,
	count(*)::int AS count
FROM judged
GROUP BY 1, 2, 3, 4, 5, 6, 7
WITH DATA;--> statement-breakpoint
CREATE UNIQUE INDEX "statistics_participant_status_key" ON "statistics_participant_status" (
	"conference_id", "expected", "has_status", "payment_status", "documents_done", "documents_problem",
	"did_attend"
) NULLS NOT DISTINCT;
