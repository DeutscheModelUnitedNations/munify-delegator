CREATE TYPE "reviewed_paper_channel" AS ENUM('EMAIL', 'SLACK', 'WEBHOOK');--> statement-breakpoint
CREATE TABLE "reviewed_paper_notice" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"team_member_id" text NOT NULL,
	"channel" "reviewed_paper_channel" NOT NULL,
	"told_up_to" timestamp(3) NOT NULL,
	"paper_ids" text[] NOT NULL,
	"status" "webhook_fire_status" NOT NULL,
	"webhook_id" text,
	"http_status" integer,
	"session_url" text
);
--> statement-breakpoint
CREATE TABLE "reviewed_paper_setting" (
	"user_id" text PRIMARY KEY,
	"email" boolean DEFAULT true NOT NULL,
	"slack" boolean DEFAULT false NOT NULL,
	"digest" boolean DEFAULT true NOT NULL,
	"webhook_id" text,
	"notices_since" timestamp(3),
	"hint_shown_at" timestamp(3),
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX "reviewed_paper_notice_team_member_id_channel_idx" ON "reviewed_paper_notice" ("team_member_id","channel","created_at");--> statement-breakpoint
CREATE INDEX "reviewed_paper_notice_webhook_id_idx" ON "reviewed_paper_notice" ("webhook_id");--> statement-breakpoint
ALTER TABLE "reviewed_paper_notice" ADD CONSTRAINT "reviewed_paper_notice_team_member_id_team_member_id_fkey" FOREIGN KEY ("team_member_id") REFERENCES "team_member"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "reviewed_paper_notice" ADD CONSTRAINT "reviewed_paper_notice_webhook_id_notification_webhook_id_fkey" FOREIGN KEY ("webhook_id") REFERENCES "notification_webhook"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "reviewed_paper_setting" ADD CONSTRAINT "reviewed_paper_setting_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "reviewed_paper_setting" ADD CONSTRAINT "reviewed_paper_setting_webhook_id_notification_webhook_id_fkey" FOREIGN KEY ("webhook_id") REFERENCES "notification_webhook"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
-- Whoever reviewed a paper before this release hears only of changes from now on, not of the
-- last week's at once (`reviewed_paper_setting.notices_since`).
INSERT INTO "reviewed_paper_setting" ("user_id", "notices_since")
	SELECT DISTINCT "reviewer_id", CURRENT_TIMESTAMP FROM "paper_review"
	ON CONFLICT ("user_id") DO NOTHING;
