CREATE TYPE "account_action_kind" AS ENUM('PASSWORD_RESET', 'RESET_LINK_SENT', 'FACTOR_REMOVED', 'IDENTITY_UNLINKED', 'SUSPENDED', 'UNSUSPENDED', 'SIGNED_OUT');--> statement-breakpoint
ALTER TYPE "email_kind" ADD VALUE 'ACCOUNT_CHANGED';--> statement-breakpoint
CREATE TABLE "account_action" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"conference_id" text NOT NULL,
	"user_id" text NOT NULL,
	"actor_id" text,
	"kind" "account_action_kind" NOT NULL,
	"detail" text,
	"complete" boolean DEFAULT true NOT NULL,
	"reason" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "account_action_conference_id_user_id_created_at_idx" ON "account_action" ("conference_id","user_id","created_at");--> statement-breakpoint
ALTER TABLE "account_action" ADD CONSTRAINT "account_action_conference_id_conference_id_fkey" FOREIGN KEY ("conference_id") REFERENCES "conference"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "account_action" ADD CONSTRAINT "account_action_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "account_action" ADD CONSTRAINT "account_action_actor_id_user_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;