# Announcements

What the team tells the people of its conference: announcements, each for its own audiences,
shown in a feed on the conference's pages and, if the team wants, sent by mail.

## Pieces

| Where                                              | What                                                                                                        |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `schema/announcements.ts`                          | `announcement`, `announcement_audience`, `announcement_attachment`, `announcement_read`                     |
| `#lib/helpers/announcements.ts`                    | Audience kinds and matching (`audienceMatches`, `inAudience`), states, `owesMail`, limits, the feed's order |
| `handlers/announcement/announcementService.ts`     | Create, update, publish, withdraw, duplicate, notify again, the feed, reads                                 |
| `handlers/announcement/audienceSubjects.ts`        | The conference's people as the audiences see them: one loader for feed, counts and mails                    |
| `handlers/announcement/announcementRelease.ts`     | Tells open pages of scheduled announcements whose time has come (called by `send-emails`)                   |
| `handlers/announcement/announcementPermissions.ts` | Editors' abilities, `feedReader`, attachment checks                                                         |
| `handlers/email/announcementEmails.ts`             | The `ANNOUNCEMENT` mail                                                                                     |
| `team/announcement/`                               | The editor and list; the feed and the urgent bar on the conference pages                                    |

## States

`status` is `DRAFT`, `PUBLISHED` or `ARCHIVED`; what the team sees is derived
(`announcementState`): a published one is `SCHEDULED` until `publishAt`, `PUBLISHED` while out,
`EXPIRED` after `visibleUntil`. Only `PUBLISHED` reaches readers (`isOut`). Withdrawing archives it;
it stays for the team. `editedAt` marks a change of title or text after readers could see it.

Importance is `NORMAL`, `IMPORTANT` or `URGENT` (an urgent one follows its readers across the
conference's pages); `pinned` keeps it on top. The feed orders pinned, then by importance, then
newest.

## Audiences

An announcement names any number of audiences (`announcement_audience`); whoever matches one reads
it. Kinds: `EVERYONE`, `DELEGATES`, `SINGLE_PARTICIPANTS`, `SUPERVISORS`, `APPLICANTS`, `SEATED`,
`WAITING_LIST`, `TEAM` (optionally one team role), `COMMITTEE`, `ROLE`, `SURVEY_OPTION`,
`PAYMENT_OPEN`, `PAPERWORK_OPEN`, `MINORS`, … (`AUDIENCE_KINDS`).

- **Nothing about a seat before the release.** The kinds about a seat (committee, role, `SEATED`,
  open paperwork) match nobody until `assignmentReleased`; `EVERYONE` stays everybody until then
  and narrows to those with a part (a seat, or supervising somebody who has one) once the
  conference prepares and the assignment is released. Otherwise getting an announcement would
  tell who holds a seat.
- An audience names only committees, roles and options of its own conference (INVALID_INPUT,
  and the database triggers).
- `audienceSubjects.ts` builds every person once for the feed (one person), the recipient counts
  and the mails, so the three agree on who an announcement is for.

## Feed and reads

The rows are the editors' only: the content roles (`editConferenceContent`: project management,
participant care, content lead) and system admins read, update and delete them. Everybody else
reads announcements **only through `announcementFeed`**, which answers what is out for the
caller's own part (`feedReader` is `callerUserId`, so a visitor and an AI assistant get an empty
feed). Attachments come with the feed, which hands out their download URLs itself (`files.md`).
`markAnnouncementsRead` writes `announcement_read` only for what is in the caller's feed.
The feed is live: open pages hear of announcements coming out (`created`) and being taken down.
A scheduled one is announced by the `send-emails` job once its time has come
(`releaseAnnounced`).

## Mails

With `notifyByMail`, the audience is owed an `ANNOUNCEMENT` mail for `ANNOUNCEMENT_MAIL_HOURS` (24)
from `mailSince` (the publication, or the last "notify again", which raises `mailRevision`, part of
the mail's key). So whoever is in the audience then is told, and somebody who joins weeks later
only finds it in the feed. `mailIncludesText` chooses between the whole text and the title only.
Sending follows `emails.md`.

Tests: `#lib/helpers/announcements.test.ts`, `audienceSubjects.test.ts`,
`e2e/authorization/announcements.spec.ts`, `service-paths.spec.ts`.
