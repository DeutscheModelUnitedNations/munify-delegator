CREATE TYPE "notification_webhook_kind" AS ENUM('CLAUDE_ROUTINE', 'GENERIC');--> statement-breakpoint
CREATE TYPE "webhook_fire_status" AS ENUM('SENDING', 'SENT', 'FAILED');--> statement-breakpoint
CREATE TABLE "agenda_item_subscription" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"team_member_id" text NOT NULL,
	"agenda_item_id" text NOT NULL,
	"email" boolean DEFAULT true NOT NULL,
	"slack" boolean DEFAULT false NOT NULL,
	"digest" boolean DEFAULT true NOT NULL,
	"webhook_id" text
);
--> statement-breakpoint
CREATE TABLE "notification_webhook" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"kind" "notification_webhook_kind" NOT NULL,
	"url" text NOT NULL,
	"token_ciphertext" text NOT NULL,
	"disabled_at" timestamp(3),
	"disabled_reason" text,
	"retry_after" timestamp(3),
	"last_fired_at" timestamp(3),
	"last_status" integer,
	CONSTRAINT "notification_webhook_name_check" CHECK (length("name") between 1 and 80)
);
--> statement-breakpoint
CREATE TABLE "webhook_fire" (
	"id" text PRIMARY KEY,
	"created_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp(3) DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"team_member_id" text NOT NULL,
	"webhook_id" text,
	"agenda_item_id" text NOT NULL,
	"subject_id" text NOT NULL,
	"paper_ids" text[] NOT NULL,
	"status" "webhook_fire_status" NOT NULL,
	"http_status" integer,
	"session_url" text
);
--> statement-breakpoint
CREATE UNIQUE INDEX "agenda_item_subscription_team_member_id_agenda_item_id_key" ON "agenda_item_subscription" ("team_member_id","agenda_item_id");--> statement-breakpoint
CREATE INDEX "agenda_item_subscription_agenda_item_id_idx" ON "agenda_item_subscription" ("agenda_item_id");--> statement-breakpoint
CREATE UNIQUE INDEX "notification_webhook_user_id_name_key" ON "notification_webhook" ("user_id","name");--> statement-breakpoint
CREATE INDEX "webhook_fire_team_member_id_agenda_item_id_idx" ON "webhook_fire" ("team_member_id","agenda_item_id","created_at");--> statement-breakpoint
CREATE INDEX "webhook_fire_webhook_id_idx" ON "webhook_fire" ("webhook_id");--> statement-breakpoint
ALTER TABLE "agenda_item_subscription" ADD CONSTRAINT "agenda_item_subscription_team_member_id_team_member_id_fkey" FOREIGN KEY ("team_member_id") REFERENCES "team_member"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "agenda_item_subscription" ADD CONSTRAINT "agenda_item_subscription_VN65Vsc59pxC_fkey" FOREIGN KEY ("agenda_item_id") REFERENCES "committee_agenda_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "agenda_item_subscription" ADD CONSTRAINT "agenda_item_subscription_HMsQ9sRTZn1A_fkey" FOREIGN KEY ("webhook_id") REFERENCES "notification_webhook"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "notification_webhook" ADD CONSTRAINT "notification_webhook_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "webhook_fire" ADD CONSTRAINT "webhook_fire_team_member_id_team_member_id_fkey" FOREIGN KEY ("team_member_id") REFERENCES "team_member"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "webhook_fire" ADD CONSTRAINT "webhook_fire_webhook_id_notification_webhook_id_fkey" FOREIGN KEY ("webhook_id") REFERENCES "notification_webhook"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "webhook_fire" ADD CONSTRAINT "webhook_fire_agenda_item_id_committee_agenda_item_id_fkey" FOREIGN KEY ("agenda_item_id") REFERENCES "committee_agenda_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
-- A followed agenda item and a webhook call stay in the conference of the team member they are for
-- (`assert_same_conference`, from the `conference_anchor` migration).
CREATE FUNCTION "agenda_item_subscription_same_conference"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	PERFORM assert_same_conference(TG_TABLE_NAME, ARRAY[
		(SELECT conference_id FROM team_member WHERE id = NEW.team_member_id),
		(SELECT c.conference_id FROM committee_agenda_item ai JOIN committee c ON c.id = ai.committee_id
			WHERE ai.id = NEW.agenda_item_id)
	]);
	RETURN NULL;
END $$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "agenda_item_subscription_same_conference" AFTER INSERT OR UPDATE ON "agenda_item_subscription"
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "agenda_item_subscription_same_conference"();--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "webhook_fire_same_conference" AFTER INSERT OR UPDATE ON "webhook_fire"
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "agenda_item_subscription_same_conference"();--> statement-breakpoint
-- Neither moves to another conference with a link changed later (`conference_reach_unchanged`):
-- the team member keeps its conference, and the agenda item may change only within it.
CREATE FUNCTION "agenda_item_conference_is_immutable"() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
	before_id text;
	after_id text;
BEGIN
	SELECT c.conference_id INTO before_id FROM committee_agenda_item ai
		JOIN committee c ON c.id = ai.committee_id WHERE ai.id = OLD.agenda_item_id;
	SELECT c.conference_id INTO after_id FROM committee_agenda_item ai
		JOIN committee c ON c.id = ai.committee_id WHERE ai.id = NEW.agenda_item_id;
	-- a missing agenda item is the foreign key's to refuse
	IF before_id IS NOT NULL AND after_id IS NOT NULL AND before_id <> after_id THEN
		RAISE EXCEPTION 'the conference of a % row cannot change', TG_TABLE_NAME
			USING ERRCODE = 'check_violation', CONSTRAINT = TG_TABLE_NAME || '_conference_immutable';
	END IF;
	RETURN NEW;
END $$;--> statement-breakpoint
CREATE TRIGGER "agenda_item_subscription_member_conference_immutable" BEFORE UPDATE OF "team_member_id" ON "agenda_item_subscription"
	FOR EACH ROW WHEN (OLD."team_member_id" IS DISTINCT FROM NEW."team_member_id")
	EXECUTE FUNCTION reached_conference_is_immutable('team_member', 'team_member_id');--> statement-breakpoint
CREATE TRIGGER "agenda_item_subscription_item_conference_immutable" BEFORE UPDATE OF "agenda_item_id" ON "agenda_item_subscription"
	FOR EACH ROW WHEN (OLD."agenda_item_id" IS DISTINCT FROM NEW."agenda_item_id")
	EXECUTE FUNCTION "agenda_item_conference_is_immutable"();--> statement-breakpoint
CREATE TRIGGER "webhook_fire_member_conference_immutable" BEFORE UPDATE OF "team_member_id" ON "webhook_fire"
	FOR EACH ROW WHEN (OLD."team_member_id" IS DISTINCT FROM NEW."team_member_id")
	EXECUTE FUNCTION reached_conference_is_immutable('team_member', 'team_member_id');--> statement-breakpoint
CREATE TRIGGER "webhook_fire_item_conference_immutable" BEFORE UPDATE OF "agenda_item_id" ON "webhook_fire"
	FOR EACH ROW WHEN (OLD."agenda_item_id" IS DISTINCT FROM NEW."agenda_item_id")
	EXECUTE FUNCTION "agenda_item_conference_is_immutable"();--> statement-breakpoint
-- Instant notices about a committee's papers are gone: whoever had them by mail or on Slack follows
-- every agenda item of that committee on the same channels instead. Only the summary stays per
-- committee, so these follows stay out of it (`digest` false): the committee's papers would be
-- listed twice, and a summary switched off for the committee would list them anyway.
INSERT INTO "agenda_item_subscription" ("id", "team_member_id", "agenda_item_id", "email", "slack", "digest")
SELECT gen_random_uuid()::text, tf.team_member_id, ai.id,
	bool_or(np.channel = 'EMAIL' AND np.enabled),
	bool_or(np.channel = 'SLACK' AND np.enabled),
	false
FROM "notification_preference" np
	JOIN "team_function" tf ON tf.id = np.team_function_id
	JOIN "committee_agenda_item" ai ON ai.committee_id = tf.committee_id
WHERE np.topic = 'COMMITTEE_PAPERS' AND np.channel IN ('EMAIL', 'SLACK')
GROUP BY tf.team_member_id, ai.id
HAVING bool_or(np.enabled)
ON CONFLICT DO NOTHING;--> statement-breakpoint
DELETE FROM "notification_preference" WHERE "topic" = 'COMMITTEE_PAPERS' AND "channel" IN ('EMAIL', 'SLACK');
