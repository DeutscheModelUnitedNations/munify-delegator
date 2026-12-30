-- The participant row reduced to what relations lead through (`src/api/db/participantLink.ts`).
-- Postgres inlines it into the queries reading it, so it uses the table's indexes.
CREATE VIEW "participant_link" AS
	SELECT "id", "user_id", "conference_id", "school_id" FROM "conference_participant";
