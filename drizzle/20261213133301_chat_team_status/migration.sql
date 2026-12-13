CREATE TYPE "chat_team_status" AS ENUM('SEEN', 'IN_PROGRESS', 'DONE', 'ANSWERED');--> statement-breakpoint
ALTER TABLE "chat" ADD COLUMN "team_status" "chat_team_status";--> statement-breakpoint
ALTER TABLE "chat" ADD COLUMN "team_status_at" timestamp(3);--> statement-breakpoint
ALTER TABLE "chat" ADD COLUMN "team_status_by_id" text;--> statement-breakpoint
ALTER TABLE "chat" ADD CONSTRAINT "chat_team_status_by_id_user_id_fkey" FOREIGN KEY ("team_status_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
-- Until now opening a chat read it for its inbox. A chat its inbox has read since the participant
-- last wrote counts as settled: answered when the inbox wrote last, done otherwise. Chats with
-- something unread stay without a status, open.
UPDATE "chat" SET
	"team_status" = CASE WHEN (
		SELECT "from_team" FROM "chat_message"
		WHERE "chat_message"."chat_id" = "chat"."id"
		ORDER BY "created_at" DESC LIMIT 1
	) THEN 'ANSWERED'::"chat_team_status" ELSE 'DONE'::"chat_team_status" END,
	"team_status_at" = "team_read_at"
WHERE "kind" = 'TEAM'
	AND "team_read_at" IS NOT NULL
	AND ("last_participant_message_at" IS NULL OR "team_read_at" >= "last_participant_message_at");
