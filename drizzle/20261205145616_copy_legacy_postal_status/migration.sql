-- Custom SQL migration file, put your code below! --
-- The paper registration's statuses move to `legacy_postal_status`, where only the conversion to
-- application documents reads them; the next migration takes them off `conference_participant`.
-- Rows still all pending have nothing to convert.
INSERT INTO "legacy_postal_status" ("conference_participant_id", "terms_and_conditions", "guardian_consent", "media_consent")
SELECT "id", "terms_and_conditions", "guardian_consent", "media_consent"
FROM "conference_participant"
WHERE "terms_and_conditions" <> 'PENDING' OR "guardian_consent" <> 'PENDING' OR "media_consent" <> 'PENDING';
