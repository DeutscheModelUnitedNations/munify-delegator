# Following agenda items and paper webhooks

Team members choose agenda items and are told **right away** when papers for them are handed in, by
mail, Slack or a **webhook**. One kind of webhook fires a **Claude Code routine** directly (no
software in between), so a routine can run the `papierkorrektur` skill and leave a review draft in
DELEGATOR. Today's notices about a committee's papers (`docs/architecture/team-notifications.md`)
are replaced by these subscriptions; the summary stays.

## Status

Built (PR #649); `docs/architecture/team-notifications.md` describes what exists. Settled with the
product owner:

- "Topic" means a notification topic. Papers are followed per **agenda item**, in any committee of
  the conference, by anyone with `reviewPapers` there.
- Following an item works for every channel: mail, Slack, summary, webhook.
- Webhooks are **named and owned by a user** and are picked per followed agenda item.
- Two kinds: Claude Code routine and generic.
- Firing follows submissions with the existing delay and pause, **one firing per batch**, links
  only.
- Papers that already have a review draft are left out. There is no claim.
- Firing needs the conference's AI switch. Bad tokens switch the webhook off. A test button checks
  a webhook.
- Only paper topics get the webhook channel.
- Committee functions no longer send instant paper notices. They keep the summary, with nobody
  following anything automatically.
- Existing mail and Slack choices for `COMMITTEE_PAPERS` carry over.
- Everything is managed on `/my-account/notifications`.

## 1. Following agenda items instead of committee paper notices

- **Removed:** the `EMAIL` and `SLACK` channels of `COMMITTEE_PAPERS`, and with them the
  per-committee notices in `paperNotices.ts`. A committee function keeps putting its committee's
  papers into the **summary** (`DIGEST`). The summary has its own watermark (`lastDigestAt`) and
  never reads the notice logs, so the two do not interfere.
- **New: `agenda_item_subscription`.** One row per user and agenda item (`userId`, a plain user
  ref, team side; `agendaItemId`), with channels `email`, `slack`, `digest` and an optional
  `webhookId`.
  - Anyone with `reviewPapers` in the item's conference may follow it, in their own committee or
    another. Nobody follows anything automatically.
  - Unfollowing is always allowed. A person without `reviewPapers` (any more) is not told; their
    rows stay and read as inactive.
- **Delay and pause** (`notification_schedule`) apply per agenda item and channel, as they do
  today per committee.
- **Summary** = papers of the caller's committees (as today) plus papers of the agenda items they
  follow with `digest` on, each paper once.
- **Migration:** whoever has `EMAIL` or `SLACK` on for `COMMITTEE_PAPERS` follows every agenda
  item of that committee with the same channels. The migration then deletes those rows; `DIGEST`
  rows stay. This needs a backfill in the migration itself, which `migration-upgrade` checks.

## 2. Named webhooks

- **`notification_webhook`:** `userId`, `name`, `kind` (`CLAUDE_ROUTINE` | `GENERIC`), `url`,
  encrypted `token`, `disabledAt`, `disabledReason`, `lastFiredAt`, `lastStatus`. One set per user,
  for every conference.
- **The token** is encrypted like the Slack bot tokens (key derived from `CERTIFICATE_SECRET`,
  `slackToken.ts`).
  - It is written once and never read back by the client, MCP or a data export. Replacing it
    means entering a new one.
- **`CLAUDE_ROUTINE`:**
  - The URL must match `https://api.anthropic.com/v1/claude_code/routines/trig_…/fire`.
  - DELEGATOR sends `Authorization: Bearer <sk-ant-oat01-…>`, `anthropic-version: 2023-06-01`,
    `anthropic-beta: experimental-cc-routine-2026-04-01` and the body `{"text": "…"}` (at most
    65,536 characters).
  - The answer carries `claude_code_session_url`, which is logged.
- **`GENERIC`:**
  - Any `https` URL. DELEGATOR sends JSON with `Authorization: Bearer <token>`:
    `{ conferenceId, agendaItemId, papers: [{ paperId, versionId, url }] }`.
  - Private and internal addresses are refused, so a webhook cannot reach inside the network
    (SSRF).
- **Test button** (`sendWebhookTest`): fires a harmless text marked as a test and shows the
  status, and for a routine the session link.

## 3. Firing

- **What counts:** the same rule as today's paper notices (`paperNoticeRules.ts`): `SUBMITTED` and
  `REVISED` versions, not the team's edits, paper still waiting for a review, at most a week
  back. Now grouped by agenda item.
- **When:**
  - In the `send-emails` sweep (`tellPendingPapers`).
  - Right after a submission (`announcePaperSubmission`) for people without a delay.
- **One firing per user, agenda item and channel** with every due paper as a list.
- **Payload: links only.** Paper and version ids and the paper's URL, never names or paper texts.
  The routine reads the rest over MCP with its owner's rights.
- **No duplicate work:** at firing time papers with a review draft (`paper_review_draft`, anyone's)
  are left out. Two routines fired within minutes of each other can still take the same paper;
  this is accepted.
- **Guard:** fires only in conferences with AI assistants switched on (the same switch as `/mcp`).
  The conference's AI log (`team/ai-log`) does not list firings. Each webhook shows its last status
  on the settings page.
- **Watermark and log (`webhook_fire`):** user, webhook, agenda item, newest version told, papers,
  HTTP status, session URL, time. The newest version told is the watermark, like `email_log` /
  `slack_notification` today.
  - It is claimed under the same kind of advisory lock as `claimPapers`.
  - The HTTP call runs after the commit; the row is given back when the call failed for a reason
    that is retried.
- **Errors:**
  - `429`: the papers stay due and go out in a later sweep, not before `Retry-After`. A routine
    allows 30 firings per hour, and an account 100 API firings per hour.
  - `500` / `503` / network: retried with backoff. The endpoint has no idempotency key, so a retry
    after a lost answer can start a second session.
  - `401`, `404`, and `400` from a paused routine: the webhook is switched off (`disabledAt`,
    `disabledReason`) and its owner gets a mail.

## 4. Settings page (`/my-account/notifications`)

- **Webhooks:** create (name, kind, URL, token), test, rename, replace the token, switch back on,
  delete. Shown with their last status.
- **Agenda items** per conference, grouped by committee, own committees marked: follow or unfollow,
  and the channels plus the webhook per item.
- The summary settings stay as they are.

## 5. API, permissions, rest

- **New handlers** `agendaItemSubscription/` and `notificationWebhook/` (three files each, in
  `register.ts`).
  - Abilities: a user reads and writes only their own rows (system admins as everywhere).
  - Following is checked against `reviewPapers` in the agenda item's conference
    (`assertTeamPermission`). A webhook named in a subscription must be the caller's own.
- **Pubsubs** for both tables; the settings page uses live queries.
- **Data export registry:** subscriptions and webhooks are exported, the token is left out.
- **MCP:** no tools for webhooks or subscriptions, and the tables are not readable over
  `graphql_query`.
- **Seed:** one persona that follows agenda items outside their committee and has a webhook,
  including one that is switched off.
- **Tests:**
  - Unit: due rules per agenda item, leaving out drafted papers, payload builders, error handling,
    the migration's mapping.
  - e2e: the settings page, authorization (following without `reviewPapers`, another person's
    webhook), with a mocked webhook target.
- **Docs:** `team-notifications.md`, the manual (`docs/de`, `docs/en`, notifications page), and
  CLAUDE.md.

## Open points and risks

- **Papers without an agenda item** (`paper.agendaItemId` is nullable; deleting an item sets it to
  null) reach nobody instantly any more, only the committee's summary. Should a committee-wide
  "papers without an agenda item" entry be followable?
- **What the routine does is up to its own saved prompt.** The fired text arrives wrapped in a
  `<routine-fire-payload>` block marked untrusted, so the saved prompt must refer to it, for
  example: "load papierkorrektur and prepare drafts for the papers in `<routine-fire-payload>`".
  The manual gets an example prompt.
- **Undocumented by Anthropic:**
  - whether skills load in a fired session (the DELEGATOR connector offers `papierkorrektur`
    through `read_skill` either way);
  - what happens if a routine is fired while it is still running;
  - whether `anthropic-beta` is required (the two docs pages disagree; it is sent).
- **The fire endpoint is experimental.** Headers, limits and token handling may change. The routine
  kind is kept in one module so it is easy to adjust.

Sources: <https://code.claude.com/docs/en/routines>,
<https://platform.claude.com/docs/en/api/claude-code/routines-fire>.
