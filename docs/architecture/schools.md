# Schools

Schools are shared by every conference: one `school` row per school, which applicants pick or
create by name and the team keeps tidy. A school belongs to a **person**, not to a delegation: each
participant row (`conference_participant.schoolId`) and waiting list entry names its own. A
delegation's schools are its members' (`#lib/helpers/delegationSchools`).

## Pieces

| Where                                  | What                                                                             |
| -------------------------------------- | -------------------------------------------------------------------------------- |
| `schema/schools.ts`                    | `school` (name, address, contact, `isForeignSchool`, notes), `school_suggestion` |
| `handlers/school/schoolService.ts`     | Choosing a school, search, updates, merging, deleting, per-conference history    |
| `handlers/school/schoolPermissions.ts` | Who reads which columns, who updates, merges and deletes                         |
| `handlers/school/memberSchool.ts`      | Setting a person's school (`setParticipantSchool`)                               |
| `handlers/schoolSuggestion/`           | The cleanup page's analysis: groups of schools that are most likely the same     |
| `handlers/collectiveGroup/`            | Students of one supervisor from one school, decided on together                  |
| `#lib/schemata/schoolChoice`           | The choice as forms send it                                                      |
| `team/schools/`                        | The schools page: list, details, cleanup suggestions, merging                    |
| `team/assignment/schoolRules.ts`       | The school rules the assignment checks (below)                                   |

## School choice

Wherever a person names their school (applying, as supervisor, on the waiting list, later), the
choice is an existing school (`schoolId`), the name of one to find or create (`schoolName`,
matched ignoring case and spacing), or neither. In an update, leaving both out keeps the school,
both `null` removes it (`schoolChoiceSchema`, `resolveSchoolChoice`). Applicants search schools by name
(prefix, then word prefix, then trigram similarity, most used first).

## Visibility

- **Everybody** reads every school's name, city, region, country and `isForeignSchool`
  (`PUBLIC_COLUMNS`), so applicants can pick one.
- **Participant care of any conference** (project management, participant care) reads every
  column of every school: a school's history across conferences is what tells how long it has
  been partnered.
- **Updating** is for participant care of a conference where somebody registered or waiting names
  the school (`schoolOfCaredFor`); **deleting** only as long as nobody outside their conferences
  names it (`deletableSchoolOfCaredFor`), since deleting takes it from everybody. System admins may
  do all of it.
- **Merging** folds duplicates into one target, across every conference: everything naming a
  source names the target, the target takes over missing details and all notes, the sources go.
  The caller has to be allowed to update every school involved (`assertCanUpdateSchools`).
- `notes` and the contact are the team's; the MCP classification redacts contact and notes
  (`mcp-server.md`). An AI assistant may read and merge schools in its conference
  (`e2e/authorization/mcp-schools.spec.ts`).

## School rules

The conference's rules about schools, which the assignment checks and **only warns** about
(`schoolRules.ts`, pure, used by board, sighting and summary):

- **Decided together.** The students of one supervisor from one school who applied are a group
  (`collectiveGroups`). Up to `conference.maxCollectiveGroupSize` (default 16) of them all get a
  seat or none do; a bigger group is treated like everybody else. Empty switches it off.
- **Guaranteed seats abroad.** Of one Auslandsschule (`school.isForeignSchool`, set by the team),
  at most `conference.maxGuaranteedSeatsPerForeignSchool` (default 12) people may be in
  applications marked required (`assignmentReview.required`, `assignment.md`); all Auslandsschulen
  together at most `conference.maxForeignGuaranteedSeatsPercent` (default 20) percent of the
  conference's seats that way. Empty means no limit.

Tests: `schoolService.test.ts`, `schoolRules.test.ts`, `e2e/authorization/school-delete.spec.ts`.
