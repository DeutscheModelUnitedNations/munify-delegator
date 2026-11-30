ALTER TABLE "conference" ADD COLUMN "postal_lost_after_days" integer DEFAULT 14 NOT NULL;--> statement-breakpoint
ALTER TABLE "conference_participant" ADD COLUMN "postal_sent_at" timestamp(3);--> statement-breakpoint
ALTER TABLE "conference_participant" ADD COLUMN "postal_sent_by_id" text;--> statement-breakpoint
ALTER TABLE "conference_participant" ADD COLUMN "postal_arrived_at" timestamp(3);--> statement-breakpoint
ALTER TABLE "conference_participant" ADD CONSTRAINT "conference_participant_postal_sent_by_id_user_id_fkey" FOREIGN KEY ("postal_sent_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
-- What reached the team before: the first scan kept, else (a status set by hand) the row's last change.
UPDATE "conference_participant" p SET "postal_arrived_at" = coalesce(
	(SELECT min(s."created_at") FROM "postal_scan" s WHERE s."conference_participant_id" = p."id"),
	p."updated_at"
)
WHERE EXISTS (SELECT 1 FROM "postal_scan" s WHERE s."conference_participant_id" = p."id")
	OR p."terms_and_conditions" <> 'PENDING'
	OR p."guardian_consent" <> 'PENDING'
	OR p."media_consent" <> 'PENDING';
--> statement-breakpoint
-- A shared view of documents possibly lost in the post (`#lib/dataGrid/tables/presetViews.ts`).
INSERT INTO "table_view" ("id", "table_key", "name", "state", "shared") VALUES
	('preset-participants-postal-lost', 'participants', 'Post möglicherweise verloren', '{"v":1,"visibility":{"postalShipment":true,"postalSentAt":true},"order":[],"sizes":{},"sorting":[{"id":"postalSentAt","desc":false}],"filter":{"type":"group","op":"and","items":[{"type":"condition","column":"postalShipment","operator":"is","value":"POSSIBLY_LOST"}]},"grouping":[],"groups":{"collapsed":false,"toggled":[]},"pageSize":20}'::jsonb, true)
ON CONFLICT ("id") DO NOTHING;
