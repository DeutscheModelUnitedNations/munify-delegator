# Assignment

Participant care decides who gets which role (a nation or non-state actor for a delegation, a
custom role for a single participant). It works in a **draft** on the assignment board, **applies**
it to the registrations, and **releases** it to the participants. The team always sees the
registrations as they are; participants see their role only after the release.

## Roles

`conference_role` holds what can be assigned, by `kind` (`conference_role_kind`): nations and
non-state actors go to delegations, custom roles (press, judges, …) to single participants.
Committees seat nations. The database keeps the kinds apart (`conference_role_kind` triggers) and
everything inside one conference (CLAUDE.md, "Database").

## Pieces

| Where                                                                    | What                                                                                                             |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `schema/assignment.ts`                                                   | `assignment_review`, `assignment_unit`, `assignment_unit_member`, `assignment_single_role`, `assignment_weights` |
| `#lib/assignment/state.ts`                                               | The draft on top of the live registrations (`assignmentGroups`), pure, shared by board and server                |
| `#lib/assignment/applyPlan.ts`                                           | `planApply`: what applying changes, and the errors that block it                                                 |
| `#lib/assignment/capacity.ts`, `weights.ts`                              | Seats per role, the cost weights' defaults and limits                                                            |
| `handlers/assignment/assignmentService.ts`                               | Reviews, weights, planning units, splits, conversions                                                            |
| `handlers/assignment/autoAssign.ts`, `matching.ts`, `matching.worker.ts` | The automatic distribution (Hungarian method), in a worker thread                                                |
| `handlers/assignment/applyDraft.ts`                                      | `applyAssignment`: writes the plan in one transaction and clears the draft                                       |
| `team/assignment/`                                                       | Board, sighting (`sighting/`), weighting (`weighting/`), summary and release (`finish/`)                         |

## Draft

- **Reviews** (`assignment_review`, one per delegation or single participant): stars, `flagged`,
  `disqualified`, a note, `required` (has to end up with a seat; never with `disqualified`) and
  `prioritizedRoleId` (one wish the automatic distribution treats as first). They survive applying.
- **Units** (`assignment_unit`): a whole delegation, one part of a split delegation (members in
  `assignment_unit_member`), or a single participant turned into a delegation, each with the role
  it gets (`null` takes it away). A delegation without a unit keeps what it has.
- **Planned single roles** (`assignment_single_role`): the custom role a single participant gets.
- **Weights** (`assignment_weights`, one per conference): neutral rating, weight per star, flag
  bonus, the extra for people seated at earlier conferences.

The board and the server read the draft the same way (`#lib/assignment/state.ts`). Every draft
write announces all draft tables (`announceDraftChange`), since one write creates, changes and
deletes rows at once.

## Automatic distribution

`autoAssignDelegations` matches the unassigned groups of one size to roles with exactly that many
free seats, at the lowest total cost: a wished role always beats an unwished one, rating, flag and
experience order the rest, `required` groups are seated before everybody else whenever a role fits
(`boostRequired`), ties are broken by a seeded hash, not input order. `autoAssignSingleParticipants`
does the same for custom roles, one column per free seat. Both write into the draft only.

## Apply

`applyAssignment` refuses with CONFLICT while `planApply` finds errors (an unfinished split, too
many people for a role, papers of a delegation that would be deleted). Otherwise, in one
transaction: every role ends up with exactly one delegation (groups merged into the one holding it,
else into the largest that goes there whole, else a new one); members **move** rather than being
recreated, so supervision, status and everything pointing at them survive; a delegation everybody
left is deleted; single participants turned into delegates become delegation members; members
whose role changed lose their committee seat. Then the draft is cleared; reviews and weights stay.

The summary (`finish/seatChecks.ts`) only warns: required applications left without a seat, seats
left free, school rules (`schools.md`).

## Release

`setAssignmentReleased` sets `conference.assignmentReleased`. It sends nothing; the result mails
go from the e-mail page or the `send-emails` job (`emails.md`).

**Release masking** (`authHelper/rules.ts`): every participant-side read rule that would show an
assignment comes in two variants. `maskedUntilRelease` reads the row without its assignment columns;
the other adds them back for rows of released conferences (`releasedIds`). Rumble masks per row
and follows the masks into relations, `where` and `orderBy`, so a participant can neither read nor
filter by an unreleased role. What depends on a seat (group chats, committee audiences of
announcements, the guide, the CHASE link's participants) also waits for the release.
`e2e/authorization/assignment-release.spec.ts`.

## Who

Everything here is participant care's (`manageParticipants`): the draft tables' abilities
(`participantCareDraft`), `assertCanPlanAssignment` for the mutations. The draft is never shown
to participants.
