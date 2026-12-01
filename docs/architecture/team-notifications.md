# Team notifications

How a team member hears of what waits for them: messages in the inboxes and groups they answer,
reported chats, submitted papers, their scanner's problems, and the mails to the whole team. Code
in `src/api/handlers/notification/`, rules shared with the settings page in
`#lib/helpers/teamNotifications` and `#lib/helpers/notificationSchedule`. The settings page is
`/my-account/notifications`.

## Topics and channels

- **Topics** (`notification_topic`, `topicsOf`): `PARTICIPANT_CARE`, `COMMITTEE_INBOX` /
  `COMMITTEE_PAPERS` / `CHAT_GROUP` / `ROLE_INBOX` (one per function, `teamFunctionId`),
  `TRUSTED_SHARED`, `TRUSTED_PERSONAL`, `CHAT_REPORT`, `SCAN_PROBLEM`, and `TEAM_MAILS` for
  everybody on a team.
- **Channels** (`notification_channel`): `EMAIL`, `SLACK` (delivery) and `DIGEST` (whether the
  topic is in the summary). One `notification_preference` row per member, topic, function and
  channel; without a row `defaultPreference` holds:
  - `DIGEST` on for every topic that has one (`hasDigest`: not `TEAM_MAILS`, not `SCAN_PROBLEM`,
    which is told once and kept nowhere);
  - `COMMITTEE_PAPERS` off by mail and Slack (only in the summary);
  - `TEAM_MAILS` by mail, not on Slack;
  - everything else on, mail off for whoever switched `user.messageNotificationEmails` off before
    there were topics.
- `TEAM_MAILS` never has both channels off: `setNotificationPreference` refuses the last one
  (`INVALID_INPUT`), switching everything off keeps mail (`allPreferences`), and a stored pair of
  offs reads as mail (`teamMailChannels`).

## When: delay and pause (`notification_schedule`)

One row per user (defaults without one: `DEFAULT_NOTIFICATION_SCHEDULE`), the same in every
conference, options in `notificationSchedule.ts` (checked by `notificationScheduleChangeSchema` and
table checks):

- **Delay** (`delayMinutes`, 0-240, default 15): a message or submitted paper is told once it waited
  this long; read meanwhile, it is not told. Applies to mail and Slack, inboxes, groups and papers.
- **Pause** (`cooldownMinutes`, 0-1440, default 0): after a notification about an inbox, group or a
  committee's papers on a channel, the next about it waits at least this long (also after reading).
  For the unread-messages mail, which is one per reader, the pause is per conference.
- Reports and scanner problems are always told right away.

Where it is applied:

- **Mail about unread messages** (`UNREAD_MESSAGES`, `dueEmails.ts` `unreadMailDue`): the snapshot
  gives each team member `notifyTiming` (schedule + their last sent `UNREAD_MESSAGES` mail in the
  conference). Participants keep `UNREAD_MESSAGE_MAIL_MINUTES`.
- **Slack about messages** (`slackNotifications.ts`): members without a delay are told when the
  message is written (`tellInboxOnSlack` / `tellGroupOnSlack`); everybody by the `send-emails` job
  (`tellWaitingOnSlack`, oldest unread per inbox / group), which also catches what a pause held
  back. Once until read stays (`claim` against
  `slack_notification`), the pause is checked in the same claim.
- **Submitted papers** (`paperNotices.ts`, rules in `paperNoticeRules.ts`), mail and Slack: per
  member, committee and channel, under an advisory lock, what was handed in (versions `SUBMITTED` /
  `REVISED`, not the team's edits, paper still waiting for a review, at most a week back) since the
  newest version already told. The log is the watermark: `email_log` (`PAPER_SUBMITTED`, manual,
  `subjectKey` = newest version told) and `slack_notification` (`papers:<committee>`, and the older
  `paper:<paper>` rows). Due once the oldest waited the delay and the pause is over; one paper is the
  usual mail / message, several a list. The lock only covers writing the log row (`claimPapers`);
  the mail and the Slack message go out after it commits, so no transaction waits for a second
  pooled connection. A failed mail does not count as told until it failed `MAX_MAIL_ATTEMPTS`
  times; a Slack row is taken back when Slack did not reach the member. Runs right after a
  submission (`announcePaperSubmission`, members without a delay) and in the job. Known gap: the
  watermark is `created_at`, so of two versions in one committee whose transactions overlap, one
  committing after the other was told can be missed by the notification (not by the summary).

## Summary (`teamDigest.ts`, entries in `digestEntries.ts`)

Every `digestIntervalDays` (1-3, null for none, default 1) calendar days at `digestHour` (German
time, default 8) by mail and/or Slack (`digestEmail` / `digestSlack`, at least one). `digestDue`
decides; `lastDigestAt` is set first (compare-and-set in `claimDigest`), so two runs send once, and
set back (`releaseDigest`) when nothing of it went out. A summary that went out one way but not the
other counts as sent. Papers count as new when handed in after the last summary and up to this
one's time. One
summary covers all conferences the user is on the team of and that are not over: unread messages
per inbox and group, papers per committee waiting for a review (new since `lastDigestAt`), open
reports, only for topics with `DIGEST` on. Nothing waiting: nothing is sent (the period still
counts). Mail goes straight through `mailTransport` (no conference, so no `email_log` row and no
conference text); Slack is one message per workspace, and what Slack cannot carry comes by mail.
`sendDigestPreview` sends it now as a test without touching `lastDigestAt`.

## Mails to the team on Slack (`teamMails.ts`)

`ANNOUNCEMENT` and `TEAM_WELCOME` to a team member of the conference go through
`tellTeamMailOnSlack` in the mail sweep (`emailSweep.ts` `send`): with Slack chosen they are told
there once (`slack_notification`, key `team-mail`, subject `<kind>:<subjectKey>`); the mail goes out
as well when mail is chosen too or Slack could not reach them, else its log rows are settled as
`SKIPPED` (`settleOnSlack`).

## The job

`send-emails` (`src/jobs/sendEmails.ts`) runs `runTeamNotifications` (`teamNotificationSweep.ts`)
before the mail sweeps (a failure is logged and the mails still go out): `tellWaitingOnSlack` and `tellPendingPapers` per conference not over, then
`sendDueDigests`. It needs the app's Slack secret (`CERTIFICATE_SECRET`, which encrypts the bot
tokens) and network access to `slack.com`.
