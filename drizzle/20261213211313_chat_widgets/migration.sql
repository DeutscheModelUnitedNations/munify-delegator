CREATE TYPE "chat_widget" AS ENUM('STATUS', 'CERTIFICATE', 'PAYMENT', 'DOCUMENTS', 'ROLE', 'CHECK_IN', 'UPCOMING_EVENTS', 'VENUE', 'GUIDE_PAGE', 'PAPERHUB', 'INBOX_REFERRAL');--> statement-breakpoint
ALTER TABLE "chat_message" ADD COLUMN "widget" "chat_widget";--> statement-breakpoint
ALTER TABLE "chat_message" ADD COLUMN "widget_calendar_entry_id" text;--> statement-breakpoint
ALTER TABLE "chat_message" ADD COLUMN "widget_guide_page_id" text;--> statement-breakpoint
ALTER TABLE "chat_message" ADD COLUMN "widget_inbox" "chat_inbox";--> statement-breakpoint
ALTER TABLE "chat_message" ADD CONSTRAINT "chat_message_widget_calendar_entry_id_calendar_entry_id_fkey" FOREIGN KEY ("widget_calendar_entry_id") REFERENCES "calendar_entry"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "chat_message" ADD CONSTRAINT "chat_message_widget_guide_page_id_guide_page_id_fkey" FOREIGN KEY ("widget_guide_page_id") REFERENCES "guide_page"("id") ON DELETE SET NULL ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "chat_message" ADD CONSTRAINT "chat_message_widget" CHECK ("widget" is null or ("body" = '' and "from_team"));--> statement-breakpoint
ALTER TABLE "chat_message" ADD CONSTRAINT "chat_message_widget_inbox" CHECK (("widget_inbox" is not null) = ("widget" is not distinct from 'INBOX_REFERRAL'));--> statement-breakpoint
ALTER TABLE "chat_message" ADD CONSTRAINT "chat_message_widget_calendar_entry" CHECK ("widget_calendar_entry_id" is null or "widget" = 'UPCOMING_EVENTS');--> statement-breakpoint
ALTER TABLE "chat_message" ADD CONSTRAINT "chat_message_widget_guide_page" CHECK ("widget_guide_page_id" is null or "widget" = 'GUIDE_PAGE');--> statement-breakpoint
-- A card naming one calendar entry names one of the chat's conference (`assert_same_conference`,
-- from the `conference_anchor` migration). Guide pages may be shared by several conferences: the
-- API checks that the page reaches the chat's conference.
CREATE FUNCTION "chat_message_same_conference"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	PERFORM assert_same_conference(TG_TABLE_NAME, ARRAY[
		(SELECT conference_id FROM chat WHERE id = NEW.chat_id),
		(SELECT d.conference_id FROM calendar_entry e JOIN calendar_day d ON d.id = e.calendar_day_id
			WHERE e.id = NEW.widget_calendar_entry_id)
	]);
	RETURN NULL;
END $$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "chat_message_same_conference" AFTER INSERT OR UPDATE OF "chat_id", "widget_calendar_entry_id" ON "chat_message"
	DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "chat_message_same_conference"();
