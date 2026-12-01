# Personal data export (GDPR Art. 15)

A system admin answers a request for access (Art. 15 GDPR) from the person's card: **More actions →
Data export (GDPR)** (`#lib/components/userCard/dataExport/`). The export covers the whole person,
every conference and their account at the identity provider, and is built in the background into a
ZIP that can be downloaded for `PERSONAL_DATA_EXPORT_DAYS` (7) days.

## Who

System admins acting as themselves, nobody else (`personalDataExportPermissions.ts`): not the team of
a conference (a request goes to the association), not while impersonating, not an AI assistant
(MCP calls carry no system role). The UI shows the entry for `getCurrentUser().isAdmin`; the API
decides. The table has no abilities and no relations: only the three fields below read it.

## API (`#api/handlers/personalDataExport/`)

| Field                                       | What                                                                                  |
| ------------------------------------------- | ------------------------------------------------------------------------------------- |
| `personalDataExports(userId)` (live)        | The person's exports, latest first; `status` reads `EXPIRED` once `expiresAt` passed  |
| `requestPersonalDataExport(userId, locale)` | Inserts a `QUEUED` row and starts the run; CONFLICT while one of theirs is unfinished |
| `personalDataExportDownloadUrl(id)`         | A presigned URL of a `READY` archive; records `downloadedAt`                          |

`personal_data_export` (`schema/dataExport.ts`) keeps `subjectUserId` without a foreign key, so the
row outlives the account as the record that the request was answered. Changes are announced by id
and without one (`announce`), since the list cannot listen on ids.

## The run (`personalDataExportService.ts`)

`requestExport` locks the subject's user row, refuses a second unfinished export, inserts and
queues. The app server that was asked builds it, one export at a time per process (`queue`):
`QUEUED → RUNNING → READY | FAILED`. The process holds its queued and running exports (`held`): a
heartbeat renews their `updatedAt` every 2 minutes and fails, with an announcement, unfinished
exports nobody renewed for 10 minutes (`failStaleExports`, also on every list and request; never one
the process holds). The outcome is written only while the export is still `RUNNING`, so one failed
meanwhile is not published. A failure of the database never stops the queue. Inside `runWithLocale`
of the chosen locale:

1. `loadExportSubject` (`#api/services/dataExport/subject.ts`): the ids of everything that is the
   person's - participant rows, memberships, papers and versions, payments they pay or that cover
   them, chats they are in or wrote in, scan files - and `ownIds`, the ids that are them.
2. `collectTables` runs the registry (below) and shapes each row.
3. `identityProviderData` reads Logto's Management API (`OIDC_M2M_*`): `GET /users/{id}`
   (with SSO identities), `/users/{id}/mfa-verifications`, `/logs?userId=` (every page, at most
   10,000 entries), secrets stripped (`withoutSecrets`). Without credentials, or when the answer is
   not the account, the export goes on with `available: false` and the report says so.
4. The scan files' bytes from the bucket (missing ones are listed in `missingFiles`).
5. The report (`report.ts`, Typst on the shared DMUN template): the Art. 15(1) a–h texts
   (`dataExportInfo…` messages, to be kept in line with the privacy policy), the privacy policy link
   (`PRIVACY_POLICY_URL`, optional), what the archive holds, the identity provider section, then
   every table as labelled fields (at most 300 rows each; long structured values point to
   `data.json`).
6. `buildArchive` (fflate): `data.json` (`format: munify-delegator/personal-data-export@1`,
   `database` by table name, `identityProvider`, `files`), the PDF, `files/<purpose>/<id>-<name>`.
7. `storeGeneratedFile` under `users/<id>/personalDataExport/archive/…`; `READY`, `expiresAt` now + 7 days.

## The registry (`#api/services/dataExport/registry.ts`)

Every table of the schema has an entry, which the types demand (`{ [K in TableName]: TableEntry }`)
and `registry.test.ts` checks at runtime: **a new table or column does not compile until it is
decided here.**

- `exported(table, { title, columns, rows })`: `rows(subject)` selects the person's rows on the
  table's own columns; `columns` names a policy for **every** column: `'keep'`, `{ omit: reason }`
  (secrets, storage keys, other people's names) or `{ pseudonym: 'person' | 'team' | 'reviewer' }`.
- `excluded(reason)`: conference content and configuration, join tables, reference data.

Rules:

- Everything stored about the person is in: account, every part in a conference, what they wrote,
  what the system recorded (payments, postal status, attendance, emails sent), and what the team
  wrote about them (care notes `globalNotes`, `assignmentReview`, paper reviews and review drafts,
  reports of chats they are a party of) - with the author pseudonymised.
- Other people only as pseudonyms (Art. 15(4)): `createPseudonyms` keeps `ownIds`, numbers anybody
  else per role ("Team 1", "Korrektor\*in 2"), the same id the same pseudonym throughout one export.
- Chats: the chats they are in, but only their own messages. Reports of a chat they only answered
  in for the team are not about them.
- AI assistant calls: tool, outcome and time, not the arguments or message (they can name others).
- What they did to other people's rows as team members (reviews of others' papers, attendance they
  recorded, people they searched for, invitations they sent) is those people's data and stays out;
  content they wrote for a conference (announcements, snippets, guide edits without the text) is in.

## Expiry

`file-cleanup` (`src/jobs/fileCleanup.ts`) first sets `READY` exports past `expiresAt` to `EXPIRED`
with `fileId: null`, so the archive is collected as an unused file in the same run (after the usual
grace period). The app stops handing it out at `expiresAt` already (`effectiveStatus`).

## Not covered

- Statistics views hold no per-person rows; logs and traces (pino, OTel, Sentry) are short-lived and
  only mentioned. Listmonk, Slack and CHASE are out of scope; the report names the processors.
- Certificates are generated on demand and not stored.
- Erasure (Art. 17) is its own feature (see the TODO in `schema/users.ts`).

## Tests

Unit: `registry`, `collect`, `pseudonyms`, `identityProvider`, `report` (compiles with Typst),
`archive`, service (`runExport`, `effectiveStatus`), permissions, `fileCleanup`.
e2e: `e2e/authorization/data-export.spec.ts` (fixture `e2e/seed/dataExport.ts`).
