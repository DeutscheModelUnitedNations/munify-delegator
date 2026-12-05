# Application documents

What participants sign in the app instead of on paper: the contract and the media consent, the
reference documents they link (terms, privacy notice), and for minors one guardian sheet on paper.
The plan with its decisions and progress is `docs/plans/digital-documents.md`.

## Model (`#lib/documents/`)

- A document's content is TipTap JSON (`schema.ts`) with field, section, placeholder and link
  nodes. Fields have a type, an optional condition (`conditions.ts`: minor or adult, participation
  kind, an earlier answer) and an optional **meaning** (`meanings.ts`), a closed list
  (`termsAccepted`, the media forms and purposes). Features across conferences read answers through
  meanings, never field ids.
- `answers.ts`: what a person sees (`visibleDocument`), what is missing (`answerIssues`), the schema
  a signing is checked with (`answersSchemaFor`), and the meanings they agreed to
  (`agreedMeaningsOf`).
- `status.ts`: one document's status (`documentStatusOf`) and a person's summary
  (`documentsStatusOf`, weightiest first by `DOCUMENT_SUMMARY_ORDER`).
- `fingerprint.ts`: a version's hash over its canonical JSON and the hashes of the references it pins.

## Tables (`src/api/db/schema/documents.ts`)

`document_template` (global, system admins) → `conference_document` (draft) →
`conference_document_version` (published, immutable) ← `document_signature` (one valid per person and
document; `DIGITAL`, `PAPER` or `MIGRATED`; taken back with a reason). Around them:
`document_progress` (saved answers), `document_signature_change`, `document_signature_scan`,
`participant_document_review` (the team's `PROBLEM` / `NEEDS_HUMAN_REVIEW` mark) and the guardian
sheet (`guardian_sheet`, its signatures and readings).

## Status in three places, one rule

| Where                             | What                                                     |
| --------------------------------- | -------------------------------------------------------- |
| `documentStatusService.ts`        | many people at once in TypeScript (`documentStatusesOf`) |
| `#api/services/documentStatusSql` | the summary in SQL: participants table, mail candidates  |
| `#lib/documents/status`           | the rule itself, shared by both and the participant flow |

`documentStatuses` (GraphQL) answers the team, or a person and their supervisors. Its subscription
listens to list signals only, so every write that changes a status also announces `created`.

## Signing and the team

- `signDocument` (the person themselves, never while impersonating), `recordPaperSignature`,
  `invalidateDocumentSignature` and `setDocumentReview` (participant care, never over MCP).
- A changed name, birthday, address or conference date takes back digital signatures whose printed
  details changed (`invalidateChangedDetails`). Publishing with "everyone signs again" takes back the
  document's signatures and supersedes the guardian sheets covering them.
- PDFs are rendered with Typst after signing; `signaturePdfSweep` retries, and `documentTodo`
  counts what is still missing after an hour.

## The participant's one way (`dashboard/[conferenceId]/documents/`)

The documents page is the only participant flow; the postal registration page is gone. Its steps:
what follows (with the deadline, the conference's `postalDeadline`), the printed details, the age,
each document, and for a minor the guardian sheet: issuing it, then posting it (`reportPostalSent`),
then where it is (`PostalArrival`, from `postalSentAt`/`postalArrivedAt`; any scan notes the
arrival). Supervisors report their students' sheets there too (`StudentShipments`), and the personal
status lists one step per document (`documentChecklist`). Until a conference is converted it has no
published documents, which is why the server converts on start (below).

## Guardian sheet

One sheet per minor covers every document asking for guardians: Typst sets the text, pdf-lib draws
the marks, lines and a `print` code with a `sheetId` claim on the last page
(`#lib/documents/guardianSheet*.ts`). Scans reach `applyGuardianSheetReadings` through
`takeInPage`; a person's `MANUAL` reading stands over any scan.

## What reads the documents elsewhere

- **Media consent**: `mediaConsentService.ts` writes `conference_participant.media_consent_status`
  from the valid signatures' meanings after every change, so nametags, CHASE, badges and exports keep
  reading that column. A taken back signature counts as no consent until signed again.
- **Mails**: `postalOwed` and the SQL candidates count documents to sign, problems and guardian
  sheets not posted (or possibly lost); without a published document nothing is owed. A problem
  sends `PAPERWORK_PROBLEM` with the field `documents`.
- **Everywhere else** the team and supervisors see one status per person (`documentsStatusOf`), from
  `documentStatuses` or `summaryByParticipant`: user card, participants table, downloads, entrance
  check, announcement audiences, MCP. Co-delegates see only each other's payment.
- **Statistics**: `documentProgress`; **team overview** and `team_todo`: `documentTodo`.

## Conversion

The server's start (`startDocumentConversion` in `hooks.server.ts`, `conversionOnStart.ts`) and the
`convert-documents` job (jobs CLI) both run `documentConversion.ts`, which turns each conference's
paper registration into documents once (`conference.documents_converted_at`; new conferences start converted). It
inserts the global templates, copies and publishes them, then per person writes `MIGRATED`
signatures for `DONE` statuses (from `legacy_postal_status`; answers from `agreement_detail` or the media summary, scans
attached), a completed guardian sheet with `MANUAL` readings for a minor's `DONE` guardian consent,
and the team's review for `PROBLEM`. On start it runs in the background under a Postgres advisory
lock, so of several instances one converts and the others then find nothing left; later runs do
nothing. The e2e seed marks its conferences converted, so the start leaves the fixtures alone; the dev
seed does not, so starting the dev server converts its conferences.

The paper flow itself is gone: no template uploads, no layout editor for the forms, no reading of
the old forms, no statuses for them. Its statuses moved to `legacy_postal_status` (migration
`copy_legacy_postal_status`, only rows not all pending), which, like `agreement_detail`, has no
GraphQL type and only the conversion reads. Both can be dropped once every instance converted.
