# Application documents

What participants sign in the app instead of on paper: the contract and the media consent, the
reference documents they link (terms, privacy notice), and for minors one guardian sheet on paper.
The plan with its decisions and progress is `docs/plans/digital-documents.md`.

## Model (`#lib/documents/`)

- A document's content is TipTap JSON (`schema.ts`) with field, placeholder and link nodes; no
  sections: a part signed apart is its own document. A document may carry its own **condition**
  (`documentConditionSchema`: facts only, minor/of age and participation), stored with
  `condition_facts` (`factKeysOf`, the `participation:minor` keys it holds for) so `documentApplies`
  and `documentsStatusSql` decide whom it asks without evaluating it. Fields have a type and an optional condition (`conditions.ts`: minor or adult, participation
  kind, an earlier answer). They stand for nothing outside their document: a signature carries its
  answers with the version they were given to, and that is the whole record. No column elsewhere is
  written from them. A field is a block (`documentField`) or sits inside a sentence
  (`documentInlineField`: one-line text, number, date). **Info blocks** (`documentInfo`, an id and
  an optional condition) hold text shown only while their condition holds; fields inside one show
  only with it (`scopedFieldsOf`, used by `visibleDocument`), and its condition reads only fields
  before it. A changed info condition counts as a text change when publishing.
- **Fixed steps** (`#lib/documents/steps`): what follows, the details, the age, the guardian
  sheet, posting it and "all signed" are rows of the document list too (`conference_document.step`,
  kind `REFERENCE`, unique per conference; the migration and `addStepDocuments` give every
  conference all six). They are never deleted, keep no settings and link nowhere; the team writes a
  title and an intro text, published like a document, shown above the step's own part. They move
  like documents within `stepOrderIssue` (details and age before the first signed document, the
  sheet after the last one asking guardians, posting after the sheet, "all signed" last), checked
  in the list and by `reorderConferenceDocuments`. The participant flow goes through `flowOrder`:
  the list's order, missing steps at their usual places, a list broken since put right.
- `answers.ts`: what a person sees (`visibleDocument`), what is missing (`answerIssues`), the schema
  a signing is checked with (`answersSchemaFor`).
- `status.ts`: one document's status (`documentStatusOf`) and a person's summary
  (`documentsStatusOf`, weightiest first by `DOCUMENT_SUMMARY_ORDER`).
- `fingerprint.ts`: a version's hash over its canonical JSON and the hashes of the references it pins.

## Tables (`src/api/db/schema/documents.ts`)

`document_template` (global, system admins) → `conference_document` (draft) →
`conference_document_version` (published, immutable) ← `document_signature` (one valid per person and
document; `DIGITAL` or `PAPER`; taken back with a reason). Around them:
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

- **Media consent** is no status of its own: what a person allowed is in the answers of their
  signed media consent, read there (user card, PDF). Nametags, badges, CHASE and the exports carry
  no media mark.
- **Mails**: `postalOwed` and the SQL candidates count documents to sign, problems and guardian
  sheets not posted (or possibly lost); without a published document nothing is owed. A problem
  sends `PAPERWORK_PROBLEM` with the field `documents`.
- **Everywhere else** the team and supervisors see one status per person (`documentsStatusOf`), from
  `documentStatuses` or `summaryByParticipant`: user card, participants table, downloads, entrance
  check, announcement audiences, MCP. Co-delegates see only each other's payment.
- **Statistics**: `documentProgress`; **team overview** and `team_todo`: `documentTodo`.

## The paper flow

The paper flow is gone: no template uploads, no layout editor for the forms, no reading of the old
forms, no statuses for them. What it recorded became answers once (migration `digital_documents`):
every conference with recorded values got the document "Papieranmeldung (bisher)"
(`seed-data/paperRecord.ts`, which `paperRecord.test.ts` keeps equal to the migration's JSON, hash
and value mapping), asking nobody, so it counts for no status, and every person with values a
`PAPER` signature whose answers are their three statuses, their photo status and the readings of
their scans. The user card lists a document asking nobody when the person holds a signature of it,
and shows a signature's answers when it has no PDF (`SignatureAnswers`, `answerLines`).
`legacy_postal_status` (filled by the same migration) and `agreement_detail` stay as they
were, without GraphQL types, read only by the personal data export. Ticks are recorded in the app
now, so a scan is read for the guardian sheet's signature and date lines only.
