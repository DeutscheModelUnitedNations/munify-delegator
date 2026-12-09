CREATE TYPE "kiosk_end_reason" AS ENUM('DONE', 'STAFF', 'IDLE', 'REPLACED', 'EXPIRED');--> statement-breakpoint
CREATE TABLE "kiosk_session" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"participant_id" text NOT NULL,
	"started_by_id" text,
	"pin_hash" text,
	"pin_attempts" integer DEFAULT 0 NOT NULL,
	"claim_expires_at" timestamp(3) NOT NULL,
	"claimed_at" timestamp(3),
	"last_seen_at" timestamp(3),
	"ended_at" timestamp(3),
	"ended_reason" "kiosk_end_reason",
	"ended_by_id" text
);
--> statement-breakpoint
ALTER TABLE "document_signature" ADD COLUMN "kiosk_session_id" text;--> statement-breakpoint
CREATE UNIQUE INDEX "kiosk_session_open_key" ON "kiosk_session" ("participant_id") WHERE "ended_at" is null;--> statement-breakpoint
ALTER TABLE "document_signature" ADD CONSTRAINT "document_signature_kiosk_session_id_kiosk_session_id_fkey" FOREIGN KEY ("kiosk_session_id") REFERENCES "kiosk_session"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "kiosk_session" ADD CONSTRAINT "kiosk_session_participant_id_conference_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "conference_participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "kiosk_session" ADD CONSTRAINT "kiosk_session_started_by_id_user_id_fkey" FOREIGN KEY ("started_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "kiosk_session" ADD CONSTRAINT "kiosk_session_ended_by_id_user_id_fkey" FOREIGN KEY ("ended_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
-- A signature made in kiosk mode names a kiosk session of the person who signed, so of their conference.
CREATE FUNCTION "document_signature_kiosk_session"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	IF NEW.kiosk_session_id IS NOT NULL AND NOT EXISTS (
		SELECT 1 FROM kiosk_session WHERE id = NEW.kiosk_session_id AND participant_id = NEW.participant_id
	) THEN
		RAISE EXCEPTION 'kiosk session % is not one of participant %', NEW.kiosk_session_id, NEW.participant_id
			USING ERRCODE = 'check_violation', CONSTRAINT = 'document_signature_kiosk_session_same_conference';
	END IF;
	RETURN NULL;
END $$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "document_signature_kiosk_session" AFTER INSERT OR UPDATE OF "kiosk_session_id", "participant_id" ON "document_signature"
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "document_signature_kiosk_session"();
