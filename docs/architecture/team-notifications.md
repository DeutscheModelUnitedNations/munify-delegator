# Team notifications

How a team member hears of what waits for them: messages in the inboxes and groups they answer,
reported chats, submitted papers (by committee, and per agenda item they follow), their scanner's problems, and the mails to the whole team. Code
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
  - `COMMITTEE_PAPERS` has no mail or Slack at all (`hasInstantChannels`): it is only the summary
    switch of a committee function's papers; instant notices come from followed agenda items
    (below), and `setNotificationPreference` refuses its mail/Slack (`INVALID_INPUT`);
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
- **Submitted papers** (`paperNotices.ts`, rules in `paperNoticeRules.ts`): see "Following
  agenda items" below.

## Following agenda items (`agenda_item_subscription`)

Who may review papers in a conference (`reviewPapers`, `mayFollowAgendaItems`) follows any of its
agenda items, in committees with or without a function of theirs: one row per team member and
agenda item with `email` / `slack` / `digest` and an optional `webhookId` (`FOLLOW_DEFAULTS` for a
new one: mail and summary). Nobody follows anything until they choose; the `paper_webhooks`
migration turned the old per-committee mail/Slack choices into follows of the committee's agenda
items, kept out of the summary (the committee's summary choice still lists those papers). A follow whose role lost `reviewPapers` stays but tells nothing (`subscriptionChannels`). "All
on/off" (`setAllNotificationPreferences`) switches the follows' mail, Slack and summary too; the
follows and their webhooks stay.
API in `#api/handlers/agendaItemSubscription/` (`myFollowableAgendaItems`, `followAgendaItem`,
`updateAgendaItemSubscription`, `sendAgendaItemNotificationTest`), only for the caller themselves
and never for an AI assistant.

Telling (`paperNotices.ts`, `tellPendingPapers`): per member, agenda item and channel (`EMAIL`,
`SLACK`, `WEBHOOK`), under an advisory lock, what was handed in there (versions `SUBMITTED` /
`REVISED`, not the team's edits, paper still waiting for a review, at most a week back) since the
newest version already told. The log is the watermark: `email_log` (`PAPER_SUBMITTED`, manual,
`subjectKey` = newest version told), `slack_notification` (`papers:<agendaItem>`) and `webhook_fire`.
Due once the oldest waited the delay and the pause is over; one paper is the usual mail / message,
several a list. The lock only covers writing the log row; the mail, Slack message or webhook call
goes out after it commits. A failed mail or call does not count as told until it failed
`MAX_MAIL_ATTEMPTS` times; a Slack row is taken back when Slack did not reach the member. Runs
right after a submission (`announcePaperSubmission`, members without a delay) and in the job. Known
gap: the watermark is `created_at`, so of two versions on one agenda item whose transactions
overlap, one committing after the other was told can be missed (not by the summary).

## Webhooks (`notification_webhook`, `webhook_fire`)

A user's named webhooks (`#api/handlers/notificationWebhook/`), the same in every conference, picked
per followed agenda item:

- **Kinds**: `CLAUDE_ROUTINE` (a Claude Code routine's API trigger: fire URL
  `https://api.anthropic.com/v1/claude_code/routines/trig_…/fire`, token `sk-ant-oat01-…`; called
  with `anthropic-version` / `anthropic-beta` headers and `{ text }`, the text naming conference,
  agenda item and paper links, at most `ROUTINE_TEXT_LIMIT`) and `GENERIC` (any https URL outside a
  private network, JSON with the links, token as bearer). What each takes:
  `#lib/schemata/notificationWebhook` (shared with the form); requests and answers:
  `webhookRules.ts`; the call (no redirects, 15 s, answer read up to 4 KiB): `webhookCall.ts`.
  A generic one connects through `publicLookup`, which resolves the host and refuses it when any
  address is private, so the connection goes to the address that was checked (no DNS rebinding);
  addresses are judged by value (IPv4-mapped, NAT64, 6to4 and Teredo IPv6 by the IPv4 inside).
- **Token** encrypted with `createSecretBox('munify-webhook-token-1')` (`#api/services/secretBox`,
  as Slack's bot tokens); never answered by the API.
- **Guards**: called only in conferences with `mcpEnabled`; papers that already have a review draft
  (anybody's) are left out (`withoutDrafted`), and nothing is called when none is left; 429 sets
  `retryAfter` (Retry-After, 1 min to 6 h) and the claim is given back; 400/401/403/404/410 switch the
  webhook off (`disabledAt`, `disabledReason`) and mail its owner; anything else counts as a failed
  attempt. An answer counts only while the webhook's URL and token are still the ones called, and
  each call re-reads the webhook first (another agenda item's call may have made it wait or switched
  it off). `testNotificationWebhook` calls it with `test: true` and no papers and never switches it
  off.
- **Log**: `webhook_fire` per call (member, webhook, agenda item, newest version as `subjectId`,
  the papers, status, HTTP status, a routine's session URL). It is the watermark above, of the
  member and agenda item, so it outlives a deleted webhook (`webhookId` set null) and a replacement
  is not told the same papers again. Personal data exports give the webhook's origin only, without
  `disabledReason` (either may carry a secret).

## Summary (`teamDigest.ts`, entries in `digestEntries.ts`)

Every `digestIntervalDays` (1-3, null for none, default 1) calendar days at `digestHour` (German
time, default 8) by mail and/or Slack (`digestEmail` / `digestSlack`, at least one). `digestDue`
decides; `lastDigestAt` is set first (compare-and-set in `claimDigest`), so two runs send once, and
set back (`releaseDigest`) when nothing of it went out. A summary that went out one way but not the
other counts as sent. Papers count as new when handed in after the last summary and up to this
one's time. One
summary covers all conferences the user is on the team of and that are not over: unread messages
per inbox and group, papers per committee waiting for a review (new since `lastDigestAt`), papers
per followed agenda item (`digest` on) outside those committees, open reports, only for topics
with `DIGEST` on. Nothing waiting: nothing is sent (the period still
counts). Mail goes straight through `mailTransport` (no conference, so no `email_log` row and no
conference text); Slack is one message per workspace, and what Slack cannot carry comes by mail.
Both end with a link to `/my-account/notifications` (`notificationSettingsPage`, `digestSlackText` in
`digestEntries.ts`).
`sendDigestPreview` sends it now as a test without touching `lastDigestAt`.

## Mails to the team on Slack (`teamMails.ts`)

`ANNOUNCEMENT` and `TEAM_WELCOME` to a team member of the conference go through
`tellTeamMailOnSlack` in the mail sweep (`emailSweep.ts` `send`): with Slack chosen they are told
there once (`slack_notification`, key `team-mail`, subject `<kind>:<subjectKey>`); the mail goes out
as well when mail is chosen too or Slack could not reach them, else its log rows are settled as
`SKIPPED` (`settleOnSlack`).

## The kickoff (`teamKickoff.ts`, text in `kickoffText.ts`)

`TEAM_KICKOFF` tells a team member what they are notified about and how, from their own settings:
their function, one line per topic of `settingLines` with the channels it reaches them on right now
(`teamMailChannels` for `TEAM_MAILS`), the agenda items they follow (`mayFollowAgendaItems` roles
only), delay, pause and summary from their schedule, whether the conference's workspace finds
them (`slackUserOf`), how the Slack app works, and the settings link. A template like every mail
(`emailTemplates.ts`, placeholders `function`, `list`, `follows`, `timing`, `slack`,
`settingsLink`), so the conference can rewrite it; an always-sent kind without a switch
(`isSentOnNewFunction` for its badge).

- **When:** `giveTeamFunction` sends it for every new function of any kind, in the background
  (`kickOffFunction`, logged on failure), `subjectKey` = the function's id, about that function.
  `sendTeamKickoff` (team member handler, `manageTeam`, at most 200 members of the conference,
  NOT_FOUND for others) sends it by hand from the team table, row by row or for the selection,
  logged with the sender and a fresh key, about all their functions (their team role without one).
- **How:** always by mail (`sendByHand`) and, when the workspace knows them, as a Slack direct
  message in the same words (`fillNoticeText` + `kickoffSlackText`: links as Slack links, the list
  as bullets, the settings button as a link), whatever their own choices: it is about those
  choices. Nothing is written down for Slack; it is not a `TEAM_MAILS` mail.
- No inbound Slack route exists: the text says replies to the app reach nobody.

## The job

`send-emails` (`src/jobs/sendEmails.ts`) runs `runTeamNotifications` (`teamNotificationSweep.ts`)
before the mail sweeps (a failure is logged and the mails still go out): `tellWaitingOnSlack` and `tellPendingPapers` per conference not over, then
`sendDueDigests`. It needs the app's Slack secret (`CERTIFICATE_SECRET`, which encrypts the bot
tokens and webhook tokens) and network access to `slack.com` and `api.anthropic.com` (and the
hosts of generic webhooks).
