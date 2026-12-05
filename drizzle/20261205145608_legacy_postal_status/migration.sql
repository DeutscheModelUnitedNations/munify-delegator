CREATE TABLE "legacy_postal_status" (
	"conference_participant_id" text PRIMARY KEY,
	"terms_and_conditions" "administrative_status" NOT NULL,
	"guardian_consent" "administrative_status" NOT NULL,
	"media_consent" "administrative_status" NOT NULL
);
--> statement-breakpoint
ALTER TABLE "conference" DROP CONSTRAINT "conference_guardian_consent_file_id_stored_file_id_fkey";--> statement-breakpoint
ALTER TABLE "conference" DROP CONSTRAINT "conference_media_consent_file_id_stored_file_id_fkey";--> statement-breakpoint
ALTER TABLE "conference" DROP CONSTRAINT "conference_terms_and_conditions_file_id_stored_file_id_fkey";--> statement-breakpoint
ALTER TABLE "conference" DROP CONSTRAINT "conference_contract_file_id_stored_file_id_fkey";--> statement-breakpoint
ALTER TABLE "conference" DROP COLUMN "guardian_consent_file_id";--> statement-breakpoint
ALTER TABLE "conference" DROP COLUMN "media_consent_file_id";--> statement-breakpoint
ALTER TABLE "conference" DROP COLUMN "terms_and_conditions_file_id";--> statement-breakpoint
ALTER TABLE "conference" DROP COLUMN "contract_file_id";--> statement-breakpoint
ALTER TABLE "legacy_postal_status" ADD CONSTRAINT "legacy_postal_status_T2MHvUBMQlEC_fkey" FOREIGN KEY ("conference_participant_id") REFERENCES "conference_participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;