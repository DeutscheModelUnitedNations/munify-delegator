CREATE TYPE "document_invalidation" AS ENUM('NEW_VERSION', 'DETAILS_CHANGED', 'TEAM');--> statement-breakpoint
CREATE TYPE "document_kind" AS ENUM('SIGNED', 'REFERENCE');--> statement-breakpoint
CREATE TYPE "document_participation" AS ENUM('DELEGATE', 'SINGLE', 'SUPERVISOR');--> statement-breakpoint
CREATE TYPE "document_review" AS ENUM('PROBLEM', 'NEEDS_HUMAN_REVIEW');--> statement-breakpoint
CREATE TYPE "document_signature_via" AS ENUM('DIGITAL', 'PAPER', 'MIGRATED');--> statement-breakpoint
CREATE TYPE "guardian_reading_source" AS ENUM('SCAN', 'MANUAL');--> statement-breakpoint
CREATE TYPE "guardian_reading_value" AS ENUM('YES', 'NO', 'UNCLEAR');--> statement-breakpoint
CREATE TABLE "conference_document" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"conference_id" text NOT NULL,
	"template_id" text,
	"title" text NOT NULL,
	"kind" "document_kind" NOT NULL,
	"audience" "document_participation"[] DEFAULT '{}'::"document_participation"[] NOT NULL,
	"needs_guardian_signature" boolean DEFAULT false NOT NULL,
	"guardian_count" integer DEFAULT 2 NOT NULL,
	"guardian_text" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"draft_content" jsonb NOT NULL,
	"draft_updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"draft_updated_by_id" text,
	"current_version_id" text,
	CONSTRAINT "conference_document_guardian_count" CHECK ("guardian_count" in (1, 2))
);
--> statement-breakpoint
CREATE TABLE "conference_document_version" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"document_id" text NOT NULL,
	"number" integer NOT NULL,
	"title" text NOT NULL,
	"content" jsonb NOT NULL,
	"hash" text NOT NULL,
	"requires_resign" boolean NOT NULL,
	"referenced_version_ids" text[] DEFAULT '{}'::text[] NOT NULL,
	"published_by_id" text
);
--> statement-breakpoint
CREATE TABLE "document_progress" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"participant_id" text NOT NULL,
	"document_id" text NOT NULL,
	"version_id" text NOT NULL,
	"answers" jsonb NOT NULL,
	"section_index" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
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
);
--> statement-breakpoint
CREATE TABLE "document_signature_change" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"signature_id" text NOT NULL,
	"field_id" text NOT NULL,
	"before" jsonb,
	"after" jsonb,
	"reason" text NOT NULL,
	"changed_by_id" text
);
--> statement-breakpoint
CREATE TABLE "document_signature_scan" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"signature_id" text NOT NULL,
	"scan_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_template" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"title" text NOT NULL,
	"kind" "document_kind" NOT NULL,
	"audience" "document_participation"[] DEFAULT '{}'::"document_participation"[] NOT NULL,
	"needs_guardian_signature" boolean DEFAULT false NOT NULL,
	"guardian_count" integer DEFAULT 2 NOT NULL,
	"guardian_text" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"content" jsonb NOT NULL,
	"updated_by_id" text,
	CONSTRAINT "document_template_guardian_count" CHECK ("guardian_count" in (1, 2))
);
--> statement-breakpoint
CREATE TABLE "guardian_sheet" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"participant_id" text NOT NULL,
	"guardian_names" text[] NOT NULL,
	"pdf_file_id" text,
	"superseded_at" timestamp(3),
	CONSTRAINT "guardian_sheet_guardian_count" CHECK (cardinality("guardian_names") between 1 and 2)
);
--> statement-breakpoint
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
);
--> statement-breakpoint
CREATE TABLE "guardian_sheet_signature" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"sheet_id" text NOT NULL,
	"signature_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "participant_document_review" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"participant_id" text NOT NULL,
	"document_id" text NOT NULL,
	"review" "document_review" NOT NULL,
	"note" text,
	"reviewed_by_id" text
);
--> statement-breakpoint
CREATE INDEX "conference_document_conference_id_idx" ON "conference_document" ("conference_id","sort_order");--> statement-breakpoint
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
ALTER TABLE "guardian_sheet" ADD CONSTRAINT "guardian_sheet_pdf_file_id_stored_file_id_fkey" FOREIGN KEY ("pdf_file_id") REFERENCES "stored_file"("id") ON UPDATE CASCADE;--> statement-breakpoint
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
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "guardian_sheet_reading_same_conference"();
--> statement-breakpoint
CREATE TRIGGER "conference_document_conference_id_immutable" BEFORE UPDATE OF "conference_id" ON "conference_document"
	FOR EACH ROW EXECUTE FUNCTION conference_id_is_immutable();
