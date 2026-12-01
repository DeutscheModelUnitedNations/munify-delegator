ALTER TYPE "notification_channel" ADD VALUE 'DIGEST';--> statement-breakpoint
ALTER TYPE "notification_topic" ADD VALUE 'TEAM_MAILS';--> statement-breakpoint
CREATE TABLE "notification_schedule" (
	"user_id" text PRIMARY KEY,
	"delay_minutes" integer DEFAULT 15 NOT NULL,
	"cooldown_minutes" integer DEFAULT 0 NOT NULL,
	"digest_interval_days" integer DEFAULT 1,
	"digest_hour" integer DEFAULT 8 NOT NULL,
	"digest_email" boolean DEFAULT true NOT NULL,
	"digest_slack" boolean DEFAULT false NOT NULL,
	"last_digest_at" timestamp(3),
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "notification_schedule_delay_check" CHECK ("delay_minutes" between 0 and 240),
	CONSTRAINT "notification_schedule_cooldown_check" CHECK ("cooldown_minutes" between 0 and 1440),
	CONSTRAINT "notification_schedule_digest_interval_check" CHECK ("digest_interval_days" is null or "digest_interval_days" between 1 and 3),
	CONSTRAINT "notification_schedule_digest_hour_check" CHECK ("digest_hour" between 0 and 23),
	CONSTRAINT "notification_schedule_digest_channel_check" CHECK ("digest_email" or "digest_slack")
);
--> statement-breakpoint
ALTER TABLE "notification_schedule" ADD CONSTRAINT "notification_schedule_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;