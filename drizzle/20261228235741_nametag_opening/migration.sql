CREATE TABLE "nametag_opening" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"conference_participant_id" text NOT NULL,
	"opened_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "nametag_opening_conference_participant_id_key" ON "nametag_opening" ("conference_participant_id");--> statement-breakpoint
ALTER TABLE "nametag_opening" ADD CONSTRAINT "nametag_opening_wEBHsi3vhsik_fkey" FOREIGN KEY ("conference_participant_id") REFERENCES "conference_participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;