# Application documents

What participants sign in the app instead of on paper: the contract and the media consent, the
reference documents they link (terms, privacy notice), and for minors one guardian sheet on paper,
with a page per document for the guardians to sign.
The plan with its decisions and progress is `docs/plans/digital-documents.md`.

## Model (`#lib/documents/`)

- A document's content is TipTap JSON (`schema.ts`) with field, placeholder and link nodes; no
  sections: a part signed apart is its own document. A document has no condition of its own: it
  asks a person only when something of it shows for them before they answer (`showsAnythingFor`
  in `applies.ts`: text outside conditions, or a field or info block whose fact condition holds).
  Publishing stores the `participation:minor` keys that holds for as `condition_facts`
  (`contentFactKeys`, null for all), so `documentApplies` and `documentsStatusSql` decide whom it
  asks without reading the content. Besides the title, a document (and a template) has one
  setting, `guardians_sign`: a minor's guardians sign it too, the whole document on the guardian
  sheet (signed documents only, not steps). Publishing derives `audience` (every part for a signed
  document) and `needs_guardian_signature` (on the document and on the version, from
  `guardians_sign`) (`publishedFacts`); the publish button compares the setting with the current
  version's too (`draftIsPublished`). Templates store none of the derived columns. Fields have a type and an optional condition (`conditions.ts`: minor or adult, participation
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
  conference all six). They are never deleted, keep no settings and link nowhere. Only the guardian
  sheet takes a team-written title and intro text (published like a document, shown above the
  step's own part); the locked steps (`isLockedStep`) are read-only: the API refuses edits and
  publishing with CONFLICT, the team page shows them without an editor. They move
  like documents within `stepOrderIssue`: what follows, the details and the age open the list
  (`LOCKED_START`), sending the sheet and "all signed" close it (`LOCKED_END`), the guardian sheet
  moves freely after the last document asking guardians; checked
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
`participant_document_review` (the team's `PROBLEM` mark) and the guardian sheet (`guardian_sheet`,
its signatures and readings). All of it, the paper flow's conversion included, came in the one
migration `digital_documents`; it writes its rows after every `ALTER` of the new tables and then
checks the deferred triggers (`SET CONSTRAINTS ALL IMMEDIATE`), as Postgres alters no table with
trigger events pending and drizzle runs all pending migrations in one transaction.

A **paper-only** document (`paper_only`) counts for the people it asks like any other, but only
participant care records its signature (`recordPaperSignature`); `signDocument` and
`saveDocumentProgress` refuse it (`signableOf`), the flow leaves it out until recorded and names it
as missing (`paperOnlyOpen`), a reset keeps its saved answers, and it holds back no guardian sheet.

**Who is a minor**: below the conference's `age_of_majority` (18 unless the team sets 14 to 21) on
its first day, or without a birthday, everywhere: `ofAgeAtConference` in TypeScript,
`minorAtConferenceSql` and the statistics view in SQL. A changed age of majority takes back digital
signatures whose recorded `minor` no longer holds, as a changed start does.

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
- **Starting over**: the person resets their documents themselves (`resetMyDocuments`, never while
  impersonating) as long as they never downloaded a guardian sheet of theirs: the download route
  records their first download before rendering (`guardian_sheet.downloaded_at`,
  `recordOwnSheetDownload`; participant care's and impersonated downloads don't count), which fixes
  their answers, and the button asks before it. A reset takes back their signatures made in the app
  with reason `RESET` (kept as a record, but the statuses and the flow treat the document as open,
  not as to sign again); what the team recorded on paper stays. It deletes saved answers (not those
  of a paper-only document), supersedes the sheets standing for the reset signatures and clears the
  kept steps and the shipment, under a lock on the participant row that the download and issuing a
  sheet take too.
- A changed name, birthday, address, conference date or age of majority takes back digital
  signatures whose printed details or `minor` changed (`invalidateChangedDetails`). Publishing with
  "everyone signs again" takes back the document's signatures. Every taking back supersedes only the
  guardian sheets standing for the signatures taken back (`supersedeSheetsOf`).
- **The shipment belongs to the current sheet**: issuing a sheet or superseding one forgets
  `postalSentAt`/`postalArrivedAt` (`forgetShipments`), so the new sheet is owed, reminded of and
  can be reported as posted; a scan of a superseded sheet notes no arrival.
- The confirmation mail (`DOCUMENTS_SIGNED`) goes once per set of valid signatures, decided under an
  advisory lock (`sendOnceByHand`), so a signing and the PDF sweep at the same moment send it once.
- Every document PDF (a signature's, the guardians' document, the merged one) is numbered
  "Seite x von y" by `#api/services/pageNumbers` after Typst (whose footers leave the number out):
  each number is a content stream of its own that the page names, so numbering a merged PDF again
  replaces the parts' numbers and the count runs through the whole file.
- PDFs are rendered with Typst after signing; `signaturePdfSweep` retries, and `documentTodo`
  counts what is still missing after an hour.

## The participant's one way (`dashboard/[conferenceId]/documents/`)

The documents page is the only participant flow; the postal registration page is gone. Its steps:
what follows (with the deadline, the conference's `postalDeadline`), the printed details, the age,
each document, and for a minor the guardian sheet: issuing it, then posting it (`reportPostalSent`),
then where it is (`PostalArrival`, from `postalSentAt`/`postalArrivedAt`; any scan notes the
arrival). Supervisors report their students' sheets there too (`StudentShipments`), and the personal
status lists one step per document (`documentChecklist`).

## Kiosk mode (`#api/handlers/kioskSession/`, `src/routes/kiosk/`)

On the registration day participant care hands a person a device of the team so they finish their
documents there, where they left off. **Hand over device** in the user card (Formalities tab,
`KioskHandover.svelte`, `manageParticipants`, only while documents are open) starts a
`kiosk_session` (`startKioskSession`): either on this device with an exit PIN (4 to 6 digits,
scrypt, `pinHash` masked from every reader), or as a QR code for another tablet. Either way a
one-time claim link (`/kiosk/claim/<token>`, `KIOSK_CLAIM_MINUTES`) binds the session to the device
that opens it: it sets the cookie `kiosk_session` (`<sessionId>.<MAC>`, `kioskToken.ts`). A device
with a signed-in account may claim only a session with a PIN (`NEEDS_PIN`), so nobody's account is
left behind unlocked. One open session per participant (`kiosk_session_open_key`); a new one ends
the old (`REPLACED`).

- **Identity**: `kioskHandle` (before the OIDC handle) reads the cookie into `locals.kiosk`; while
  the session is open `requestIdentity` answers the participant as a user without roles, never the
  account signed in on the device, and nobody once it ended. Signatures made there are the person's
  own (`callerAsThemselves`) and record `kioskSessionId` (trigger
  `document_signature_kiosk_session_same_conference`: the session is the signer's).
- **Lockdown**: only `/kiosk*`, `/api/graphql` and `/_app/` are served (others redirect to `/kiosk`
  or answer 403), and `kioskFieldGuard` (yoga plugin) refuses every root field outside its allowlist
  (the documents flow's own fields). The page hides footer and account links; `DocumentsFlow` with
  `kiosk` drops downloads, reset, the postal guide and the posting steps: a minor's guardian sheet is
  issued there and the team prints it.
- **Ending**: the person's "done" (`finishKioskSession`, `DONE`), the team (`endKioskSession`,
  `STAFF`, also from the user card), idle for `KIOSK_IDLE_MINUTES` (`IDLE`; the page sends
  `kioskHeartbeat` while touched, `kioskActivity.svelte.ts`) or the claim expiring unclaimed
  (`EXPIRED`). The device leaves kiosk mode by `POST /kiosk/exit` with the PIN
  (`KIOSK_PIN_ATTEMPTS` tries, then the session ends and only signing out is left) or by signing its
  account out (`signOut`), which also works for a forgotten PIN.
- The signature pad takes one pointer at a time and ignores a resting hand after a pen was used
  (`#lib/documents/signatureInput`).

## Guardian sheet

One sheet per minor covers every document guardians sign (`needs_guardian_signature`), and
the guardians sign each of them on its own: every document is printed in full as the minor saw and
answered it (`guardianDocumentBody`: every field with its answer, nothing marked), starting on a new page and ending in its signature block: a framed box naming the document, its version and when the child
signed it beside the page's code, then per guardian name, place/date and signature line. Typst
never splits the box across pages, and it takes the document's last block or two along
(`keep-with-signature`, measured), so the signed page always shows the end of what is signed. Only the pages with a block are printed, signed and sent; every other page
carries a yellow banner not to print or send it. After the documents follow, for reading, the
informational documents they refer to (terms, privacy notice), in the versions the signed ones
pinned (`referencedVersionIds`). The text is set close (9.5 pt, small headings, page
margins just clear of the marks), so a block follows its document's text where it ends instead of
at a fixed place: Typst reports where each block's lines start (`<guardian-signature>` metadata,
read with `typst query` by `compileAndQueryTypst`, checked by `signaturePlacementsOf`), and pdf-lib
draws the alignment marks, the lines and the code of that page exactly there
(`#lib/documents/guardianSheet`, `SIGNATURE_BLOCK`). Each page's code names the sheet and the
document and carries the page's areas (at least 28 mm and as large as its modules need, as main's
printed pages), so a scan sets the readings of that document only (a code naming a sheet always names its
document too). A sheet is a print template,
not evidence (the scan is), so it is never stored: it is rendered for each download by `GET
/dashboard/<conferenceId>/documents/guardian-sheet/<sheetId>`, with fresh codes, for the person and
participant care (`assertCanDownloadGuardianSheet`, asked in-process through
`mayDownloadGuardianSheet`; supervisors don't download it), limited to 20 renders per account in ten
minutes. A failed render answers 500 and the button (`GuardianSheetButton`) shows a toast to try
again. In the flow, sending an issued sheet is three steps: where it goes (`GuardianAddressStep`; once
passed, the address stays as the step's note for good), the animated postal guide
(`SheetGuide`, main's scenes, the print step keeping only the signature page; passed once watched
to its end, `postalGuideCompletedAt`, and can be watched again), then the download and the "posted"
report (`GuardianPostStep`). The person's other download
buttons play it as a dialog first (`withGuide` → `passPostalGuide`, `PostalGuideHost` in the
authenticated layout), unless it was watched or skipped during this visit; the team's buttons don't.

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
every conference with recorded values got the paper-only document "Papieranmeldung (bisher)"
(`seed-data/paperRecord.ts`, which `paperRecord.test.ts` keeps equal to the migration's JSON, hash
and value mapping), asking every part, with the answers being a person's three statuses (where any
was not pending), their photo status and the readings of their scans. Whoever's paper registration
was complete as main's statistics counted it (contract and media consent done, below 18 the
guardians' consent too) holds a `PAPER` signature of it, dated when their post arrived; everyone
else with values has them as saved answers (and the team's `PROBLEM` mark where a status was a
problem) until participant care records their signature, the form starting from those answers
(`PaperSignatureModal`). The user card opens a signature's answers when it has no PDF, and saved
answers where nobody signed (`SignatureAnswers`, `answerLines`). The old statuses, `agreement_detail`
and the uploaded paper forms are gone. Ticks are recorded in the app now, so a scan is read for the
guardian sheet's signature and date lines only.

## Dev seed (`src/api/db/seed-dev/documents.ts`)

Every conference with assigned seats has the templates published (Seed 5's contract twice, the
second version taking back earlier signatures); the others keep drafts. Where the documents are
unlocked, `addDocumentStates` gives the personas fixed states (`PERSONA_PLANS`) and spreads the crowd
over the rest (`crowdPlan`). Seed 9 ran the paper registration before (`addPaperRecord`): its
paper-only record is signed on paper for three of four accepted people and open (saved answers,
every second a problem) for the rest. Where each state is:

| State                                  | Seed 5 (deadline ahead)            | Seed 9 (deadline passed) | Seed 7 / 8 (running, after)  |
| -------------------------------------- | ---------------------------------- | ------------------------ | ---------------------------- |
| nothing started                        | `dev-mixed-team`                   | `dev-head-delegate`      |                              |
| information read only                  | `dev-mixed-supervisor`             |                          |                              |
| halfway, answers saved                 | `dev-head-delegate`                | `dev-single`             |                              |
| to sign again (new version)            | `dev-single`                       |                          |                              |
| team marks a problem                   | `dev-single`                       |                          |                              |
| signed on paper                        | `dev-supervisor` (contract)        |                          |                              |
| minor, nothing done yet                |                                    | `dev-delegate-minor`     |                              |
| minor, sheet issued, not posted        | `dev-single-minor`                 |                          |                              |
| minor, posted by the supervisor        | `dev-delegate-minor`               |                          |                              |
| minor, posted long ago (possibly lost) |                                    | `dev-single-minor`       |                              |
| minor, arrived, one guardian unclear   |                                    |                          | `dev-delegate-minor` (7)     |
| minor, complete                        |                                    |                          | `dev-single-minor`, both (8) |
| everything signed                      | `dev-delegate`, `dev-nsa-delegate` | `dev-delegate`, …        | everyone else                |

The PDFs are missing after seeding: the dev server's signature sweep renders the signatures',
guardian sheets get theirs by issuing them again.

## Confirmation mail

Once a person has signed everything they sign, `DOCUMENTS_SIGNED` (`documentsSignedEmail.ts`) lists
the documents and attaches one PDF: their valid signatures' PDFs merged in the order of the document
list (`signedDocumentsPdf.ts`). The flow's last step downloads the same merged PDF
(`documents/signed-pdf`, `SignedList`) with the documents they refer to appended in the versions
they pinned (`renderReferencesPdf`, the section the guardians' document ends with,
`#lib/documents/referencesTypst`): rendered for each download (same limits as the guardians'
document, `downloadRenders.ts`), never stored, since the signatures' own PDFs are the record. It goes only when every in-app
signature has its PDF (`pdfsReady`; paper signatures have none and are listed only); when a render
failed, the PDF sweep sends it after rendering, with `APP_URL` for the link. The email log keeps one
row per set of signatures (`subjectKey`), so signing and sweep never send it twice. Above 10 MB
nothing is attached (`attachmentsWithin`).
