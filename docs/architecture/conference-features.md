# Conference features

Smaller domain features of a conference that CLAUDE.md only names. Each section says where the
code lives and which rules are not obvious from it.

## Calendar

`src/api/db/schema/calendar.ts`, handlers `src/api/handlers/calendar/` (days, tracks, entries),
`place/`, `calendarFeed/`; team page `team/calendar`.

- **Days, tracks, entries.** A track is a parallel strand of the programme (a committee's
  sessions, a workshop line). It belongs to the conference, not to a day: the days it runs on are
  `calendar_day_to_calendar_track`. An entry belongs to one day and runs on at least one track
  (`entryTrackIdsSchema`), and only on tracks that run on its day: the trigger
  `calendar_entry_track_runs_on_day` refuses anything else (mapped by `databaseRuleError`).
- **Who a track is for**: committees (`calendar_track_to_committee`) and roles
  (`calendar_track_to_conference_role`: a non-state actor's delegation, a custom role's single
  participant). Their dashboards show what is next on it.
- **Places** (`place`) are venues with address, coordinates, directions and an optional site plan
  file; an entry may name one and a room.
- **Survey-limited entries** (`calendar_entry_to_survey_option`): an entry naming survey options is
  read only by people who picked one of them, and by the conference's team. An entry naming none is
  for everybody who reads the schedule. Deleting an option an entry names is refused (`bOnDelete:
'restrict'`), since that would silently widen the entry's audience. The rule is in
  `calendarEntryPermissions.ts`: three `read` rules (no options, own answer, team).
- **Who edits**: `manageParticipants` (project management and participant care) creates, updates
  and deletes days, tracks and entries (`assertCanManageCalendarDay`). Times are checked by
  `entryTimesSchema` on create and on the written row on update.
- **Subscription feed** (`/calendar/<token>.ics`, `calendarFeed/`): one row per person and
  conference; the link carries the row's id and a MAC of it (`calendarFeedToken.ts`, key derived
  from `CERTIFICATE_SECRET` with its own label), so the table alone opens no feed. A new row
  replaces a leaked link. The feed holds what the person may read, survey limits included.

## Scanner sessions and the entrance check

`src/api/db/schema/attendance.ts`, `src/api/handlers/attendanceEntry/`, `scanLookup/`; team pages
`team/attendance` and `team/check-in`.

- **A session** (`attendance_session`) is one occasion of the scanner, started and ended by
  participant care (`assertCanStartAttendanceSession`, `assertCanManageAttendanceSession`). Every
  device scanning for it joins it. Its name is unique in the conference ignoring case; starting a
  session with a taken name joins that one. The id is made by the client, so starting it can wait in
  the offline queue and be repeated safely.
- **Modes**: `CHECK` (scan and check), `RECORD` (only record), `BADGE` (check and hand out an access
  card, whose number is stored with the scan). Cards are only handed out online; a `BADGE` session
  refuses scans after it ended. Other sessions take late scans that a device kept while it was
  offline.
- **Scanning** (`recordScan`): any team member may scan (the scanner is on every team dashboard);
  the scanned person must take part as delegate, single participant or supervisor
  (`assertParticipantToScan`, `scanSubject.ts`). Team members are shown, never recorded: they have
  no participant row. A second scan in the same session answers `ALREADY_SCANNED`, except one with
  a card, which replaces the person's card and keeps the first scan.
- **The check** (`scanCheck.ts`, `scanIssues`): payment, terms and, for people under 18 on the day
  (`isMinor`; an unknown birthday counts as of age), the guardian's consent; survey options the
  session expects (`attendance_session_to_survey_option`) that the person picked none of; and an
  earlier scan in the session. The server decides `checkPassed` when the scan is written.
- **The entrance summary** (`assertCanReadEntranceSummary`) gives counts that name no one, still
  only to `manageParticipants`.
- `showOnCertificate` on a session decides whether certificates list it.

Scanner _logins_ that deliver postal scans (`scannerAccess/`) are a different thing: see
[postal-scans.md](./postal-scans.md).

## Age limits

`conference.participantMinAge`, `participantMaxAge`, `supervisorMinAge` (each 1–120 or empty,
`ageLimitSchema`; an empty limit switches its check off; `assertAgeRangeInOrder` refuses min > max).
The rules are one plain function, `ageIssue` in `#lib/helpers/plausibilityRules.ts`, measured on the
conference's first day (`getAgeAtConference`):

| Issue                   | Who                                                            |
| ----------------------- | -------------------------------------------------------------- |
| `tooYoung`              | participant younger than `participantMinAge`                   |
| `shouldBeSupervisor`    | participant older than `participantMaxAge`, old enough to lead |
| `tooOld`                | participant older than `participantMaxAge`, too young to lead  |
| `shouldNotBeSupervisor` | supervisor younger than `supervisorMinAge`                     |

The API, the plausibility page and the entry flows all use it, so they agree:
`applicationBlockers` (`#lib/helpers/applicationBlockers.ts`) lists the findings per person, and
`assertNoApplicationBlockers` (`#api/services/registration/applicationReadiness.ts`) refuses
sending an application (CONFLICT, naming each person and what is wrong) and a supervisor confirming
attendance. Participant care may override them (`byParticipantCareOf`).

## Waiting list

`src/api/handlers/waitingListEntry/`, team page `team/waiting-list`.

- Open only during preparation, and only to people without a place: an applicant given a role
  cannot join. Rejected applicants keep their registration and are sent here. Until the
  assignment is released nobody may learn whether they have a place, so every applicant may wait
  (refusing only those with a place would tell them). `assertWaitingListOpenFor` in the service.
- The entrant reads their own entry, and updates or leaves it until they are given a seat
  (`assignedAt` null). Hiding an entry is participant care's alone
  (`assertCanUpdateWaitingListEntry`). Participant care reads, updates and deletes the
  conference's entries.
- Seating somebody from the list (`markSeatedFromWaitingList`) keeps the date and hands the
  entry's school to the new registration.

## Withdrawal

Withdrawing a registration deletes it; nothing records it (see "Not in v1" in
`docs/plans/team-dashboard.md`).

- A single participant's own registration may be updated and withdrawn until it is sent in
  (`applied: false`, ability in `singleParticipantPermissions.ts`); participant care at any time.
- A delegation's application is withdrawn through `updateDelegation` (`applied: false`), bound to
  the registration period; participant care is not (`byParticipantCare` in
  `updateDelegationDetails`).
- Survey answers may be changed or withdrawn until the question's deadline.
- `applyDraft` notices registrations withdrawn since the assignment plan was read and refuses
  applying what would leave a delegation short.

## Document layouts

`#lib/helpers/documentLayout.ts`, editor `DocumentLayoutEditor.svelte`, mutation
`setDocumentLayout` (`documentLayoutArgsSchema` in `conferenceSettings.ts`), stored per document in
`conference.documentLayouts`.

- Documents: `certificate`, `contract`, `guardianConsent`, `mediaConsent` (`LAYOUT_DOCUMENTS`; a
  document added to `DOCUMENT_ELEMENTS` and left out of the list fails to compile).
- A layout places the generated parts on the conference's own template: a certificate's name,
  sessions and QR code; the contract's recipient, name and birthday; the consents' fields; and on
  every page of the application documents their signed code and the page number.
- Positions are fractions of the page from the top-left corner, so a layout survives a template
  uploaded again at another size. Shapes: `text`, `box`, `square` (a code), `field` (a box to
  tick or a line to sign, read off a scan; see [postal-scans.md](./postal-scans.md)).
- Text a reader sees can be `hidden`; its placement is kept.
- The PDF generator and the editor read the same values. All text goes through
  `#lib/api/pdfTextFont` (CLAUDE.md, Integrations).

## Certificates

`src/api/handlers/certificate/`, public pages `src/routes/vc/[jwt]` and
`src/routes/validateCertificate/[jwt]`.

- A certificate states who attended which conference and when (`certificateContents`), and the
  check-in sessions the person was scanned at that the team keeps on certificates
  (`certificateSessions`, `showOnCertificate`). It never states where someone was not.
- It exists once attendance is recorded; before, `issueCertificate` answers nulls. Somebody
  without a part in the conference gets NOT_FOUND.
- Who may get one (`assertCanGetCertificate`): the person themselves, their supervisor, or
  `manageParticipants` of the conference. Counting holders is `manageParticipants` only.
- **Signing**: certificates are signed codes now (`issueCertificateCode`, see
  [security.md](./security.md)), verifiable offline by anyone. Earlier ones were RS256 JWTs signed
  by a key pair derived from `CERTIFICATE_SECRET` (`deterministicRSAKeypair.ts`); that key signs
  nothing any more, but its public half stays published (`certificatePublicKey`) so old
  certificates still verify.
