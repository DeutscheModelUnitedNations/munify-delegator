# Digital application documents

> Status: built; see `docs/architecture/documents.md`.

The postal registration moves online. Contracts, consents and every answer in them are filled in and
signed in the app; **only a minor's guardians still sign on paper**, on one generated sheet, which is
the only thing sent by post and scanned. Participants of age are done without printing anything.
Every signed document is kept as a PDF.

This document is the plan. It records the decisions made with the person (2026-12-04) and how
they map onto the code. When it is implemented, it becomes `docs/architecture/documents.md`, and
`postal-scans.md` shrinks to the guardian sheet.

## Today

- The team uploads four PDF templates per conference (`contractFileId`, `guardianConsentFileId`,
  `mediaConsentFileId`, `termsAndConditionsFileId`) and places 28 fixed scan fields on them in the
  layout editor (`PAPER_FIELDS`, `documentLayouts`, `DocumentLayoutEditor.svelte`, `layoutCheck.ts`).
- The participant runs through `postal-registration/` (`postalSteps`: info, details, age, hints,
  send, arrival), downloads the generated PDF (`pdfGenerator.ts`, browser-side), signs by hand and
  posts **everything**. Minors get the guardian consent, and guardian lines in the media consent, on
  top.
- The team scans everything (`paperScan/`, scanner/WebDAV/camera), and `agreementDetail` holds what
  was ticked. Fixed statuses on `conferenceParticipant` (`termsAndConditions`, `guardianConsent`,
  `mediaConsent`, `mediaConsentStatus`) drive the table, user card, badges, nametags and CHASE.
- The seed texts (`src/api/db/seed-data/templates/*.pdf`) show what the documents say: the contract
  (binding registration, fee, "Ich habe die Vertragsbedingungen gelesen" checkbox, place/date,
  signature), the guardian consent (§§ 1626, 1629 BGB, two guardian names and signatures), the media
  consent (forms of use photo/video and by DMUN/others, 8 purposes, revocation note, signature, and
  for minors two guardians), and the Vertragsbedingungen (§§ 1–8, read only).

## Legal basis (to be confirmed by DMUN, this is not legal advice)

- The participation contract has **no required form**: a simple electronic signature (eIDAS) is
  valid. Written form (§ 126 BGB, for which § 126a would demand a qualified signature) applies only
  where a law requires it. The risk is **proof**, so each signature records what is needed to show who
  signed what: account, typed name, drawn signature, time, IP, user agent, a hash of the exact
  version, and the details it was given on.
- **Minors** need their guardians' consent (§§ 107, 108 BGB). It has no required form either, but a
  guardian's handwritten signature is the practical proof that the guardian, not the child,
  agreed. That is why it stays on paper.
- **Media consent**: GDPR consent has no form requirement, but DMUN carries the burden of proof. For
  minors under KUG § 22 the common view is a double consent (child and guardians), which the guardian
  sheet covers. Withdrawing consent stays possible through the team (see "Changes after signing").

## Decisions

| Topic                 | Decision                                                                                                                                                                      |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Signing               | Typed full name **and** drawn signature, plus an audit record embedded in the PDF                                                                                             |
| Authoring             | TipTap rich-text editor (as in the guide) with insertable field blocks and placeholders; stored as JSON, rendered with Typst                                                  |
| Global template       | One global set of documents, edited by system admins on an admin page with the same editor; **copied** into a new conference, with no update path (only "reset to template")  |
| Versions              | Draft → published versions. Each signature is tied to one version; when publishing, the team chooses per document whether existing signers must sign again                    |
| Guardians             | A **per-document flag** "guardians sign for minors" with 1 or 2 guardians; one generated sheet covers every flagged document                                                  |
| Guardian names        | The minor enters them online; they are printed on the sheet; changing them issues a new sheet                                                                                 |
| Statuses              | One **status per document per person**, mostly derived; fields can carry a closed "meaning" tag (media purposes, …) for cross-conference features                             |
| Conditions            | On documents (minor/of age, participation kind) and fields (also other answers); a part asked of some only is its own document                                                |
| Field types           | Checkbox/consent, single/multi choice, short/long text, number, date; signature at the end of each signed document                                                            |
| Changes after signing | **Team only**: participant care records a change (e.g. a withdrawn media consent), logged; nothing for participants to edit                                                   |
| Timing & audience     | Unlocked by the existing switch (`unlockPostals`, renamed); each document has an audience by participation kind                                                               |
| Flow                  | Fixed frame (info, details, age) → per document two steps (text and fields; signature) → for minors: guardian names, sheet, hints, send, arrival                              |
| Paper check           | Guardian sheet keeps QR, ArUco marks and the whole scan pipeline; it reads only the guardian lines; unclear ones go to a person                                               |
| Fallback              | Participant care can record "signed on paper" per document and attach the scan; no print-everything option for participants                                                   |
| Data changes          | A signature keeps the details it was given on. If printed details or minor status change, the affected documents fall back to "sign again"                                    |
| Permission            | Same as the document settings today: `editConferenceContent` (project management, participant care, content lead)                                                             |
| Old flow              | **Converted at release.** DONE stays done ("migrated", scans attached), pending switches to digital, old QR codes stay readable until the conference ends                     |
| Terms                 | Documents can be **reference only** (no fields, no signature), e.g. Vertragsbedingungen; signed documents link them, and the linked version is pinned and appended to the PDF |
| After signing         | PDF in the app (participant and team), confirmation mail with the PDFs, scanned guardian sheet shown with the documents                                                       |

## Content model (`#lib/documents/`)

A document's content is a TipTap document (the guide's editor and node set, `#lib/guide/`, extended
with these nodes):

- No sections (dropped 2026-12-05): a document is one step for participants. What is signed apart
  or asked of some people only is its own document, with its own `condition` (facts only) beside
  audience and guardians in its settings.
- `documentField`: `{ fieldId (uuid, stable across versions), type, label, help?, required,
condition?, meaning?, … }`, a block node per type:
  - `checkbox`: no attributes of its own. A required checkbox is an "I accept" box.
  - `choice`: `{ multiple, options: [{ optionId, label, meaning? }] }`
  - `text`: `{ multiline, maxLength }`
  - `number`: `{ min?, max?, integer }`
  - `date`: `{ min?, max? }`
- `placeholder`: inline `{{Name}}`, `{{Geburtsdatum}}`, `{{Adresse}}`, `{{Konferenz}}`,
  `{{Konferenzbeginn}}`, `{{Gebühr}}`, `{{Bankverbindung}}`, `{{Postanschrift}}`, … from a closed
  list (`DOCUMENT_PLACEHOLDERS`), filled per person on display and in the PDF. This covers what the
  layout editor's text elements print today.
- `documentLink`: inline link to a reference document of the same conference. A required checkbox in
  the same document stays disabled until every linked document was opened in the flow.

Pure logic, each unit tested:

- `schema.ts`: zod schemas of the node attributes and the whole content (`documentContentSchema`),
  used by the API on every save and publish. Field ids are unique and options are non-empty.
- `conditions.ts`: `condition = { all?: Condition[], any?: Condition[], not?: Condition } | { minor:
boolean } | { participation: ParticipationKind[] } | { field: fieldId, equals | includes | filled }`;
  `evaluate({ condition, facts, answers })`. The same function runs in the browser (what is shown)
  and on the server (what is required when signing). Conditions may name only fields that come
  earlier in the document (checked on save; no cycles).
- `answers.ts`: `answerSchemaFor(version, facts)`, the zod schema of a complete answer set (required
  fields only where their condition holds; hidden fields' answers dropped).
- `meanings.ts`: `FIELD_MEANINGS`, a closed enum: `mediaPhoto`, `mediaVideo`, `mediaByDmun`,
  `mediaByOthers`, `mediaInternal`, `mediaDocumentation`, `mediaPapers`, `mediaPress`, `mediaWebsite`,
  `mediaSocial`, `mediaSearch`, `mediaAdvertising`, `termsAccepted` (the current `AGREEMENT_FIELDS`
  minus signatures). `mediaConsentOf(answers)` gives back ALL/PARTIAL/NONE, so nametags, CHASE and
  the media overview keep working.
- `markdown.ts`: Markdown ↔ content with field directives, for MCP and for writing the global
  template's seed (shares `#api/services/markdownTokens`). An MCP tool to edit drafts comes later.
- `fingerprint.ts`: `versionHash(content, referencedVersions)` and `detailsSnapshot(user,
conference)`. The snapshot holds what the placeholders print plus the minor status.

## Data (`src/api/db/schema/documents.ts`)

- `documentTemplate`: the global set. Holds `title`, `kind` (`SIGNED` | `REFERENCE`), `content`,
  `needsGuardianSignature`, `guardianCount` (1 | 2), `audience` (participation kinds), `sortOrder`.
  Read and edited by system admins only.
- `conferenceDocument`: per conference, copied from the templates when the conference is created
  (and offered via "add from template" later). Holds `conferenceId`, `templateId?` (origin, for
  "reset to template"), `title`, `kind`, `audience`, `needsGuardianSignature`, `guardianCount`,
  `sortOrder`, `draftContent`, `draftUpdatedAt`, `currentVersionId?`. Edits are refused when
  `expectedDraftUpdatedAt` is stale, as in the guide.
- `conferenceDocumentVersion`: `documentId`, `number`, `content` (frozen), `hash`, `publishedAt`,
  `publishedById`, `requiresResign`, and the pinned versions of the reference documents it links
  (`referencedVersionIds`). Immutable.
- `documentProgress`: `participantId`, `documentId`, `versionId`, `answers` (draft), `updatedAt`.
  It keeps the answers when the person leaves, and is deleted on signing.
- `documentSignature`: `participantId`, `versionId`, `answers`, `signerName`, `signatureFileId`
  (drawn, SVG in the bucket), `signedAt`, `ip`, `userAgent`, `detailsSnapshot`, `pdfFileId`, `via`
  (`DIGITAL` | `PAPER` | `MIGRATED`), `recordedById?` (team member for paper/migrated), `scanIds?`
  (paper/migrated), `invalidatedAt?` and `invalidatedReason?` (`NEW_VERSION` | `DETAILS_CHANGED` |
  `TEAM`). A partial unique index allows one valid signature per participant and document.
- `documentSignatureChange`: team-recorded changes after signing (field, before, after, reason, by,
  at). The signature's answers are updated and the PDF regenerated with a change log page.
- `guardianSheet`: `participantId`, `guardianNames` (`PersonName[]`), `signatureIds` (the signatures
  it covers), `issuedAt`, `supersededAt?` (its PDF is rendered on each download, never stored). A new sheet is issued when names or covered
  signatures change; old sheets' codes are then refused (as a new print today).
- `guardianSheetReading`: per sheet, document and guardian, `signed`/`placeDate` as
  `yes`/`no`/`unclear`, with `SCAN` | `MANUAL` (it replaces `agreementDetail`).
- `participantDocumentReview`: a team status per participant and document (`PROBLEM`), for
  what can't be derived. (`NEEDS_HUMAN_REVIEW` and the note were dropped later: nobody needed them.)

**Status per document per person** (`documentStatusOf`, `#lib/documents/status.ts`, with a SQL twin
for the table engine like `postalShipmentOf`): `NOT_REQUIRED` (audience/condition), `OPEN`,
`IN_PROGRESS`, `RESIGN` (invalidated), `AWAITING_GUARDIAN`, `COMPLETE`, `PROBLEM`. A whole-person
summary (`documentsStatusOf`) feeds badges, `team_todo`, reminders and the open issues mail.

Triggers: `conferenceDocument`, version, signature, sheet and review join the
`assert_same_conference` set (signature: participant ↔ version's document). Versions and signatures
are immutable apart from invalidation, `answers` via changes, and `pdfFileId`.

Removed after the conversion: the four template file columns, the postal parts of `documentLayouts`
(the certificate's layout stays), `termsAndConditions`, `guardianConsent`, `mediaConsent`,
`mediaConsentStatus` and `agreementDetail`. `postalSentAt`/`postalArrivedAt` stay and now mean the
guardian sheet. The data export registry (`dataExport/registry.ts`) gets every new table and column.
IP and user agent are pseudonymised in exports and kept only as long as the signature is kept.

## Authorization

Permissions files per handler (`conferenceDocument`, `documentSignature`, `guardianSheet`,
`documentTemplate`):

- Templates: `systemAdmin` only.
- Documents, drafts, versions: write with `editConferenceContent` (`teamConference`). Read drafts with
  the same permission. Read published versions as the team, or as a participant in the document's
  audience once documents are unlocked.
- Signatures, progress, sheets: the person themselves (own participant row) reads and writes progress,
  signs, and issues sheets. `manageParticipants` reads everything, records paper signatures, changes,
  readings and reviews, and invalidates. Supervisors (`facts.supervised`) read the **status only** (a
  masked rule: no answers, no IP) and report a sheet as sent, as today.
- AI assistants (MCP): statuses only. Answers, names, IP and signature images are classified personal
  data and redacted.
- Impersonating someone can never sign (as with reporting sent today): `signDocument` refuses when
  `ctx.oidc.impersonator` is set.

## Signing (`documentSignatureService.ts`)

`signDocument({ documentId, versionId, answers, signerName, signatureSvg })`:

1. Load participant, version (must be the current version), facts (minor at conference start via
   `ofAgeAtConference`, participation kind), and the details snapshot.
2. Validate `answers` against `answerSchemaFor(version, facts)`. `signerName` must match the stored
   name (normalised, `normalizePersonName`). The SVG is size-limited, sanitised to paths only, and
   must be non-empty.
3. In a transaction: insert the signature (IP and user agent from the request event), delete the
   progress, publish.
4. After commit: render the PDF with Typst (`documentTypst.ts`: the brand template from
   `typstTemplate`, the text with placeholders filled, answers shown in place of the fields, the
   signature block with typed name and drawn signature, an **audit page** with signature id, version
   hash, time, IP, user agent, details snapshot; the pinned reference documents appended), store it,
   set `pdfFileId`, publish. A failed render is retried by a sweep (the signature is valid without the
   PDF; the PDF is evidence copy).
5. Once the person's last document is signed (and for an adult, once nothing else is owed), queue the
   confirmation mail with every signed PDF attached (new email kind `DOCUMENTS_SIGNED`, attachments as
   the announcement mails already send them).

**Accessibility**: the drawn signature is a canvas (`SignaturePad.svelte`, pointer events, undo,
clear). A screen-reader user gets an "I cannot draw a signature" option that signs with the typed
name alone (recorded as such). The person agreed to "typed + drawn"; this exception is an open point
below.

**Invalidation**: publishing a version with `requiresResign` invalidates every valid signature of the
document (`NEW_VERSION`). Changing a user's name, birthday or address, or a conference's start date,
re-checks `detailsSnapshot`: what the placeholders print or a changed minor status invalidates
(`DETAILS_CHANGED`) the affected signatures and supersedes the person's guardian sheet. The team sees
why on the user card. Invalidation publishes, and the reminder mails pick it up.

## Participant flow (`dashboard/[conferenceId]/documents/`)

`postal-registration/` becomes `documents/` ("Anmeldeunterlagen"). Its links in mails, manual,
`teamWidgets`, `routeHelp` and the dashboard tiles move with it. The step logic extends `postalSteps`
into `documentSteps()` (pure, tested), using the same `ShownFlowStep` frame: done steps collapse,
progress is kept, and reopening a step undoes nothing kept.

1. **Info**: what follows and what (only) minors post. Fixed text.
2. **Details**: check the printed details (`DetailsCheck`, as today, fingerprinted).
3. **Age**: confirm minor/of age at conference start (`AgeQuestion`, as today). It decides the
   conditions.
4. **Per document in the person's audience, in `sortOrder`** (reference documents are not steps; they
   open from links in a drawer and are marked as read):
   - the text with its visible fields (Formsnap fields built from the field nodes,
     `#lib/components/form/`). The draft answers save to `documentProgress` as the person goes;
   - **sign**, a step of its own: typed name, drawn signature, "verbindlich unterschreiben". Done shows the signed date
     and a PDF download.
5. **Only for minors with a flagged document**:
   - **guardians**: enter 1–2 names (`guardianCount` of the flagged documents, the maximum);
   - **sheet**: download the guardian sheet (server-rendered, see below) and watch the postal guide
     (`#lib/components/postalGuide/`, shortened: one sheet, no staples);
   - **send** and **arrival**: as today (`reportPostalSent`, `postalShipmentOf`).
6. **Done**: every PDF to download. For minors, also the scanned sheet once it has arrived.

Supervisors: `StudentShipments` becomes a students' documents overview (status per document, who
still owes a guardian sheet, report sent for a group). Supervisors who attend in person sign their
own documents (the audience includes "supervisor, attending").

## Guardian sheet (`guardianSheetTypst.ts`, `paperScan/`)

One sheet (one page; more only if many flagged documents) per minor, rendered by Typst **on the
server**:

- header: conference, the child's name, birthday, address;
- per flagged document: title, version number and short hash, signature date, a short summary of the
  child's answers (e.g. the media purposes ticked), and the consent text the document defines for
  guardians (an attribute `guardianText` on the document, defaulting to the § 1626/1629 BGB sentence
  of today's guardian consent);
- per guardian (the printed name): a place/date line and a signature line;
- four ArUco marks and a signed QR code per page, as today (`issueDocumentCodes` → a new code kind
  naming the sheet, the page and its fields).

The fields are generated, so the layout editor, `PAPER_FIELDS`, `documentLayouts` (for postal
documents) and `layoutCheck` go away. Typst places the marks and lines at **absolute positions**
(`place(dx, dy)` in mm), which the code carries as areas, so `readPaper` reads them as it reads the
fields placed today. The template prints nothing inside the fields, so no ink needs measuring in the
browser (`printedInk: []`). A pipeline case per sheet shape goes into `pipeline/cases.ts`.

Reading writes `guardianSheetReading`. A document's guardian part is complete when every printed
guardian's signature reads `yes` (a person settles `unclear`). A sheet that is no longer current
(superseded) is stored as a scan but completes nothing, and the team is told. Scanner logins,
WebDAV, camera, queue and sandbox stay as they are. Only what a page stands for changes.

## Team side

- **`team/documents/`** (new team page: registry entry, tour, skeleton, manual pages): a list of
  documents (signed/reference, audience, guardian flag, version, how many signed). There's an editor
  per document (TipTap with field blocks; side panel for the selected field's settings, condition
  builder, meaning tag), a **preview as participant** (toggles: minor/adult, participation kind;
  walks the real flow without saving), **publish** (a diff to the last version and the "require
  re-sign" choice with the count it affects), "reset to template", and "add from template".
- **`dashboard/document-templates/`** (system admins, account menu next to Slack workspaces): the same
  list and editor for the global templates, without versions.
- **User card** (`FormalitiesTab`): per document status, signed version, answers, PDF, audit, changes,
  and actions: record a change, invalidate, record "signed on paper" (with upload, through the
  existing `uploadScanFor`), review status. Guardian sheet: names, readings, scans.
- **Participants table**: a column per document status (columns from the conference's documents,
  in the table source), a media consent summary from the meaning tags, guardian sheet shipment as
  today. The shared view "Post möglicherweise verloren" stays.
- **`team/postal-registration/`**: only guardian sheets now (scanner, batches, student shipments).
- **Team overview / `team_todo`**: unclear guardian readings, documents in review, failed PDF renders.
- **Statistics**: completion per document over time; shipments as today.
- **Emails** (`dueEmails`): the postal reminders become "documents to sign" (open, in progress, re-sign)
  and "guardian sheet owed" (minor, signed, sheet not sent or lost). There's a new `DOCUMENTS_SIGNED`
  confirmation mail with PDFs, and a "please sign again" mail on invalidation (kinds, texts and
  footers in `emailKinds`/`emailKindTexts`).
- **Nametags / CHASE / exports** read `mediaConsentOf` instead of the column.

## Global template content

The seed and the conversion share one source: `src/api/db/seed-data/documentTemplates/*.md` (Markdown
with field directives, converted by `markdown.ts`), written from today's seed PDFs:

| Template                         | Kind      | Guardians | Fields                                                                                    |
| -------------------------------- | --------- | --------- | ----------------------------------------------------------------------------------------- |
| Verbindliche Anmeldung (Vertrag) | SIGNED    | yes, 2    | `termsAccepted` checkbox (required, links Vertragsbedingungen), placeholders for fee/bank |
| Einwilligung Bildnutzung         | SIGNED    | yes, 2    | photo/video, by DMUN/others, the 8 purposes (all with meanings), revocation note          |
| Vertragsbedingungen              | REFERENCE | –         | –                                                                                         |
| Datenschutzhinweise              | REFERENCE | –         | – (today only linked as a URL)                                                            |

Today's separate guardian consent becomes the contract's `guardianText`. The dev seed gets personas
for every state: adult open/in progress/signed/re-sign, minor awaiting guardian (sheet issued, sent,
lost, scanned unclear, complete), signed on paper, migrated. Its sheets are rendered and "scanned"
like `seed-dev/postalScans.ts` today.

## Conversion at release

One migration plus a one-time data step in it (as the guide's), checked by `migration-upgrade` CI:

1. Create the tables, insert the global templates (rendered to JSON at build time from the seed
   Markdown and committed as a migration data file, so the migration does not depend on app code).
2. For every conference: copy the templates as documents and publish version 1 (their texts may
   differ from the conference's old PDFs, so the team is asked on the team overview to review them).
3. For every participant: `termsAndConditions = DONE` gives a `MIGRATED` contract signature (scans
   attached). `mediaConsent = DONE` gives a media signature with answers from `agreementDetail` (or
   from `mediaConsentStatus` where there are no details: ALL → all purposes, NONE → none). For a minor,
   `guardianConsent = DONE` gives a sheet marked complete (`MANUAL` readings, migrated). `PROBLEM` /
   `NEEDS_HUMAN_REVIEW` give a `participantDocumentReview`. Everything else stays open and goes
   through the digital flow.
4. Drop the old columns and tables, and the template files' references (`file-cleanup` removes the
   bytes).
5. Old QR codes (the current code kind) **stay readable until each conference is `POST`**: a page of
   them is kept as a scan and its guardian lines complete the migrated document's guardian part. The
   other boxes complete nothing, since the person signs digitally now. That reading path is removed in
   a later release.

## Phases

Each phase ends type-checked (`bun run check`), with its unit tests and the affected e2e specs
(`e2e/documents/`, `e2e/authorization/documents.spec.ts`, own fixtures in `e2e/seed/`).

1. **Model**: `#lib/documents/` (schemas, conditions, answers, meanings, status, fingerprint,
   Markdown), schema and migration (without the conversion), handlers with permissions, and the
   global template seed.
2. **Authoring**: TipTap field/placeholder/link nodes, the team page with editor, preview and
   publish, the admin template page, copy on conference creation, tour and manual.
3. **Signing**: the participant flow, `SignaturePad`, `signDocument`, Typst PDF and audit page, PDF
   sweep, confirmation mail, invalidation on version and detail changes.
4. **Guardian sheet**: names, sheet rendering with marks and codes, the new code kind in `paperScan`,
   readings, pipeline cases, the postal page for sheets only, supervisors' overview.
5. **Team views**: user card, table columns, statistics, `team_todo`, reminders, nametags/CHASE via
   meanings, data export registry, MCP classification.
6. **Conversion and removal**: the data migration, the old code path read-only, removing the layout
   editor, `pdfGenerator`'s postal part, the template uploads and `agreementDetail`. Then
   `docs/architecture/documents.md`, `postal-scans.md`, CLAUDE.md, CLAUDE-UI.md and the manual (de/en,
   screenshots).

## Progress

**Phase 1 (model) is done** (2026-12-04), except the authorization e2e spec:

- `#lib/documents/`: `schema.ts` (node attributes, `documentContentSchemaFor` for publishing,
  `draftContentSchema` for saving, `fieldsOf`, `mapDocumentLinks`), `conditions.ts`, `answers.ts`
  (`visibleDocument`, `answerIssues`, `answersSchemaFor`, `agreedMeaningsOf`), `meanings.ts`
  (`mediaConsentOf`), `status.ts`, `fingerprint.ts`, with unit tests.
- `src/api/db/schema/documents.ts` and the `digital_documents` migration, with same-conference
  triggers for every new table and `…_version_of_document` (a signature or progress row names a
  version of its own document), mapped in `databaseRuleError`.
- Handlers: `documentTemplate` (system admins), `conferenceDocument` (create, add from templates,
  update draft and settings with `expectedDraftUpdatedAt`, reset to template, publish with
  `requiresResign`, delete while unpublished), `documentSignature` (read abilities only: own rows,
  participant care, supervisors without answers or names, no AI assistant).
- Global templates in `src/api/db/seed-data/documentTemplates.ts`; the dev seed inserts them and
  copies them into every conference as unpublished drafts. Data export registry entries for every
  table.

Where phase 1 differs from the plan above:

- The templates are TypeScript builders (fixed ids), not Markdown. `markdown.ts` waits for the MCP
  tool that edits drafts; the conversion migration can render its JSON from the builders.
- Document links hold any document id (conference documents have nanoids, not UUIDs).
  Copying templates points their links at the conference's copies.
- The status had `IN_REVIEW` (the team review `NEEDS_HUMAN_REVIEW`) next to `PROBLEM`; dropped again, only `PROBLEM` stays.
- The data export keeps IP and user agent: they are the person's own data. AI assistants never
  read them (no MCP rule reaches signatures).
- The guardian sheet tables (`guardianSheet`, `guardianSheetSignature`, `guardianSheetReading`)
  and `documentSignatureScan` / `documentSignatureChange` exist already, so phase 4 needs no
  schema change.

**Phase 2 (authoring) is done** (2026-12-04):

- `e2e/authorization/documents.spec.ts` with its fixture `e2e/seed/documents.ts` (written, not run
  yet).
- Editor: `#lib/components/documents/editor/` (`documentExtensions.ts` with field,
  placeholder and document link nodes; `FieldPanel`, `ConditionBuilder`), the shared
  `DocumentWorkspace` (text, settings, preview, one save), `DocumentView` (the participant's
  rendering, reused by the flow in phase 3), `DocumentPreview`. Pure helpers in
  `#lib/documents/editing.ts` (new fields, rule lists) and `diff.ts` (what publishing changes).
- `team/documents/` (registry entry, skeleton, tour, manual section `formalities#documents`) with
  add (from templates or empty), publish (changes, re-sign choice with the count from the new
  `validSignatureCount` field), reset to template, delete while unpublished.
- `dashboard/document-templates/` for system admins, in the account menu. Content roles of any
  conference now read the templates (to add them); only system admins write them.
- `seedConference` copies every template into a new conference in its transaction.

**Phase 3 (signing) is done** (2026-12-04):

- `documentSignatureService.ts`: `saveDocumentProgress`, `signDocument` (current version only,
  answers through `answersSchemaFor`, the typed name against the profile with `signerNameMatches`,
  printed details complete), the PDF (`#lib/documents/documentTypst.ts`, audit page with IP, user
  agent, version hash and the pinned references), `invalidateChangedDetails` (called after
  `updateUser` and `updateConference` touch printed details; supersedes guardian sheets).
- GraphQL: `myDocumentSituation`, `saveDocumentProgress`, `signDocument` (FORBIDDEN while
  impersonating or for an AI assistant). Signed PDFs and drawn signatures are readable by the
  person and participant care (`storedFilePermissions`).
- Participant page `dashboard/[conferenceId]/documents/` (dashboard tile, manual section
  `participant/dashboard#documents`), `SignaturePad`, e2e `e2e/documents/signing.spec.ts` with
  conference C in `e2e/seed/documents.ts` (written, not run yet).
- Deviations from the text above: the pad sends **strokes** (numbers), the server draws the SVG,
  so nothing needs sanitising. The PDF sweep runs **in the server** every five minutes
  (`signaturePdfSweep.ts`), since the jobs image has no Typst. The `DOCUMENTS_SIGNED` mail
  attaches the PDFs (`RenderedEmail.attachments`; none above 10 MB together, the page is linked
  anyway) and waits until every in-app signature of the set has its PDF: if one is still missing,
  the sweep sends it after rendering (once per set, checked in the email log). The frame reuses the postal registration's progress columns (`postalInfoRead`, …);
  `postal-registration/` stays until the guardian sheet replaces it (phase 4).

**Phase 4 (guardian sheet) is done** (2026-12-04):

- `#lib/documents/guardianSheet.ts` fixes where the sheet's marks, lines and code sit. It also
  holds the areas the code carries (`sheetAreas`), the readings per guardian and
  `guardianPartComplete`. The sheet is drawn by `guardianSheetDraw.ts`, its text by
  `guardianSheetTypst.ts`.
- `guardianSheetService.ts` provides `issueGuardianSheet`, `renderGuardianSheetPdf`,
  `applyGuardianSheetReadings` (a person's `MANUAL` word stays, and a worse scan never takes back a
  `YES`), `setGuardianReading` and `supersedeSheetsOf`. Publishing with a re-sign supersedes the
  sheets of the signatures it takes back.
- GraphQL: `issueGuardianSheet` (the minor themselves) and `setGuardianReading` (participant care).
- Scans: `takeInPage` sends a sheet's page to its readings and never to the old statuses. Camera,
  WebDAV, folder and upload need no change. A pipeline case per sheet shape runs in every simulated
  scan.
- The participant flow gets a `guardians` step after the documents. It takes the names and then
  shows the PDF, a re-issue button and whether the sheet arrived.
- Deviations:
  - **No new code kind.** The sheet's page carries a `print` code with an optional `sheetId` claim
    (`s`), so every scanner path keeps working.
  - **One signature block for all documents** on the sheet: per guardian, one place/date line and
    one signature line (fields `sheetGuardian1PlaceDate` … `sheetGuardian2Signature`). The reading
    is written for every document the sheet stands for.
  - **Typst 0.10 sets only the text.** pdf-lib draws the marks, lines and code on the last page at
    exact millimetres, as the open point allowed. Typst 0.10 has no `context`, so the last page is
    found with `locate`.
  - Only the last page carries marks and a code. A long sheet's other pages are text only.
- Left for phase 5 and 6: settling readings in the user card (done in phase 5), the supervisors'
  view of their students' sheets, and trimming `team/postal-registration/` to sheets.

**Phase 5 (team views) is done** (2026-12-04):

- `documentStatusService.ts` works out every document's status for many people at once
  (`documentStatusesOf`, `summaryByParticipant`). GraphQL: `documentStatuses` (the team, or a
  person and their supervisors) and `documentTodo` (participant care). They listen to list signals
  only, so writes that change a status also announce `created`.
- `#api/services/documentStatusSql` is the same summary in SQL. The participants table's
  `documentsStatus` column and the mail sweep use it. A throwaway Postgres confirmed it matches the
  JS rules (signed, open, minor without sheet, minor with both guardians, team problem).
- User card (`sections/SignedDocuments.svelte`): status, signing day and PDF per document, the review
  mark, "take signature back" (`invalidateDocumentSignature`), "signed on paper"
  (`PaperSignatureModal`, `recordPaperSignature`, answers entered on the document itself) and the
  guardian sheet with its readings settled by hand.
- Team overview and `team_todo`: unclear guardian sheets, documents in review, signatures whose
  PDF is still missing after an hour.
- Statistics: `documentProgress` (per document, a count per status and signatures per day), the
  `DocumentProgress` widget, and the MCP statistics block.
- Mails: once a conference has published documents, `postalOwed` means a document to sign, a
  problem, or a minor's sheet not posted or possibly lost. `POSTAL_RECEIVED` means every document
  complete. The SQL candidates follow the same rule.
- Supervisors' tables show the documents summary in place of the paper status.
- Deviations:
  - **No new mail kinds.** The postal reminders keep their kinds and switch what they count. Their
    texts still speak of the post; phase 6 rewrites them with the conversion.
  - **`mediaConsentStatus` stays as a written-through column.** `mediaConsentService.ts` sets it
    from the valid signatures' meanings after every signing, recording, taking back and re-sign
    publish. Nametags, CHASE, badges and exports keep reading it unchanged. A taken back signature
    counts as no consent (`NOT_SET`) until signed again. People who never signed a media document
    keep the paper flow's value.
  - **Guardian consent fields** (2026-12-06): any field can carry the mark, whatever its type,
    condition or required flag. Everyone answers it in the app; a minor's sheet prints the marked
    fields with their answers, which the guardians approve by signing. The first version allowed
    only required checkboxes shown to minors alone, left unanswered and confirmed by label.
    `guardian_text` is no longer written.
  - **The guardian sheet carries the documents in full** (2026-12-06): each with its text and only
    the marked fields; issuing it plays the restored postal guide,
    whose end downloads it. The sheet's PDF is rendered on each download (`guardian_sheet.pdf_file_id`
    dropped): it is only a print template, and a failed render shows at once instead of waiting
    for a sweep. Only its last page, with the signature lines, is printed and sent: it alone gets
    marks and the code, the pages before carry a yellow banner not to print them.
- Left for phase 6: per-document columns in the table (only the summary exists), the mail texts,
  and the supervisors' download of their students' sheets (done 2026-12-09: the supervisors' page
  `student-documents/` with a matrix per student and document, printing the sheets one by one or
  together, which fixes the student's answers like their own download, and reporting them posted;
  `documents.md`, "Supervisors").

**Phase 6 (conversion) is done for this release; the removal follows in the next** (2026-12-04):

- The conversion is the `convert-documents` job (`documentConversion.ts`), not a SQL migration. A
  migration cannot rebuild the copies' links and version hashes (`canonicalJson`, SHA-256) the way
  the app does. The job copies and publishes the templates through the same services and is
  idempotent (`conference.documents_converted_at`; new conferences start converted). It ran against
  a throwaway Postgres with old-flow people: done statuses became `MIGRATED` signatures, a minor's
  guardian consent a completed sheet, a media detail its answer, a problem a review, and a second
  run did nothing.
- Who signed for a minor's guardians was never recorded, so a migrated sheet has one line (`–`)
  with `MANUAL` readings.
- Media answers without details come from `mediaConsentStatus`: `ALLOWED_ALL` agrees to every
  purpose, anything else to none.
- **Not removed yet**: the old statuses, `agreement_detail`, the template uploads, the layout
  editor, `pdfGenerator`'s postal part and the full `team/postal-registration/`. The job reads them,
  so they can only go once it has run in production. The release after it drops the columns and
  tables (step 4), the old code path (step 5) and this code, and rewrites the postal reminder texts.
- Docs: `docs/architecture/documents.md`, a note in `postal-scans.md`, the CLAUDE.md index, and the
  manual's "who is how far" (de/en). No new screenshots.

**The participant side of the old flow is gone** (2026-12-05): the documents page is the one way
for participants and supervisors. It took over the deadline, sending the guardian sheet and where it
is, and the supervisors' list of sheets they posted. The postal registration page, its dashboard
tile, the postal guide video and the downloads of the paper forms for participants and supervisors are
removed, the personal status lists the documents, and the deadline reminder links the documents.
What still belongs to the old flow is the team side (layout editor, template uploads, the paper forms
in the user card) and the data the conversion job reads; both go with the next release. Because no
participant flow is left for unconverted conferences, the server runs the conversion on start
(`conversionOnStart.ts`, one instance at a time under an advisory lock); the job stays for running it
by hand.

**The team side of the old flow is gone too** (2026-12-05): the four template uploads and their
layouts, the user card's old status rows and form download, reading the old forms (`agreementDetail`
handler, `issueDocumentCodes`, the form fields 1 to 28) and the person tab of the postal page. The
three statuses left `conference_participant` for `legacy_postal_status` (copied by a migration, only
rows not all pending), which has no GraphQL type; it and `agreement_detail` are read only by the
conversion and can be dropped once every instance converted. Everything that showed the three
statuses (table, downloads, entrance check, mails, announcements, MCP, supervisors) shows the
documents summary now; mails about documents are due only once one is published.

**Fields stand for themselves; no conversion** (2026-12-05): fields and options lose their
meaning tag, and nothing outside a document reads its answers. A signature keeps its answers with the
version it was given to, and that is the record (media consent included). Gone with it:
`mediaConsentService.ts` and the `conference_participant.media_consent_status` column with everything
that showed it (user card, nametag CSV, status download, MCP, CHASE), and the conversion
(`documentConversion.ts`, `conversionOnStart.ts`, the `convert-documents` job,
`conference.documents_converted_at`, the `MIGRATED` signature kind; earlier ones count as `PAPER`).
Instead the migration copies what was recorded into answers: the document "Papieranmeldung
(bisher)", asking nobody, with a `PAPER` signature per person holding their statuses, photo status
and scan readings, shown on the user card. `legacy_postal_status` and `agreement_detail` stay, read
only by the personal data export. Ticks are recorded in the app, so scans are read for the guardian sheet's
signature and date lines only. The sections above describe the plan as it was.

## Open points

- **Drawn signature and accessibility**: should "I cannot draw" (typed name only) be allowed for
  everyone, or only behind an accessibility hint? Vision-impaired participants attend.
- **Legal review**: DMUN should confirm the audit record, the guardian sheet wording and storing IP
  and user agent (purpose, retention) with whoever advises it on data protection.
- **§ 9 (II) of the Vertragsbedingungen** demands written form (Schriftform) for accepting them,
  which a signature in the app does not meet. The template words it for signing in the portal
  (guardians still in writing, individual agreements in text form); DMUN has to confirm or replace
  that wording before any conference uses it.
- **Who publishes forced re-signs**: today `editConferenceContent` may do everything. Should
  requiring re-signatures stay with project management?
- **Typst 0.10 placement precision** for the marks and lines must be measured against `readPaper`
  (half a millimetre matters). If it doesn't hold, the sheet's marks are drawn with pdf-lib onto the
  Typst page, as the browser does today.
- **Turning 18 between signing and the conference**: minor status is taken at conference start (as
  today), so nobody's status changes over time. Only data corrections invalidate.
