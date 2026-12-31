# Automatic emails

Every mail a conference sends to participants, supervisors and the team follows from a **state**
(an assignment released, a status set, a deadline near), never from the moment something changed.
Mutations change what is owed; only the sweep sends. That makes sending repeatable: the sweep can
run any time, as often as it likes, on any number of instances, and the log says what went out.

## Pieces

| Where                                                                       | What                                                                                                      |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `schema/emails.ts`                                                          | `email_kind`, `email_log`, `conference_email_setting`, `conference_email_text`, `conference_email_footer` |
| `#lib/helpers/emailKinds.ts`                                                | The kinds: groups, reminders, bundled kinds, CHASE-only kinds, settings that make mails due               |
| `#lib/helpers/emailTemplates.ts`                                            | Default texts and placeholders, in every language                                                         |
| `handlers/email/dueEmails.ts`                                               | `dueEmails`: which mails a conference owes whom, from its state alone (pure)                              |
| `handlers/email/emailCandidates.ts`                                         | The same rules as SQL predicates, a superset, so the snapshot reads only possible recipients              |
| `handlers/email/emailSnapshot.ts`                                           | What `dueEmails` decides from, a page at a time                                                           |
| `handlers/email/emailSweep.ts`                                              | Claims, sends, retries; the job's and the team's "send now"                                               |
| `handlers/email/emailDelivery.ts`, `emailContent.ts`, `emailText.ts`        | Rendering in the recipient's language and the conference's words                                          |
| `handlers/email/emailPacing.ts`, `emailPacer.ts`                            | Keeping a conference under its `emailsPerSecond`                                                          |
| `handlers/email/reminderRounds.ts`, `reminderSpacing.ts`, `emailBundles.ts` | Reminder rounds, gaps between reminders, several mails as one                                             |
| `handlers/email/personEmails.ts`                                            | What one person is owed now, for sending by hand from the user card                                       |
| `handlers/email/templates/`                                                 | Svelte mail templates (`NotificationEmail.svelte`), brand, Outlook head                                   |
| `team/emails/`                                                              | The e-mail page: kinds on and off, texts, footers, pacing, the log, "send now"                            |

## `dueEmails`

`dueEmails` takes a conference's state and the log and answers the mails owed: kind, person and
`subjectKey` (what the mail is about: a role, a status, a student, a reminder round). It is pure
and unit tested. **A change to a rule there needs the same change in `emailCandidates.ts`**, whose
SQL may let through people owed nothing, never leave out somebody owed one.

## Snapshot paging

The sweep never reads a whole conference. `emailSnapshot.ts` reads one of four parts at a time
(participants, waiting list, team, announcement audiences), 500 rows a page, and with each row only
what the rules read about it: the people around them (co-members, supervisors, students), their
papers' reviews, their survey answers. Kinds not asked for read nothing.

## Sweep and log

- Each mail is **claimed by writing its `email_log` row first**, unique per conference, kind,
  person and `subjectKey`, so the job's sweep, the team's "send now" and another instance never
  send one mail twice. The row is `SENDING`, then `SENT` or `FAILED`.
- A failed mail is tried again by later sweeps, up to `MAX_ATTEMPTS` (3); a claim left by a process
  that died is free again after 15 minutes.
- The `send-emails` job (`jobs.md`) sends the kinds switched on (`conference_email_setting`; no row
  means off). The team sends any kind by hand from the e-mail page, and one person's owed mails
  from the user card (`trigger: MANUAL`, `sentById`). A mail sent by hand counts as sent, except a
  reminder, which still leaves the automatic one due.
- Switching a kind on with `notifyExisting: false` marks everybody it would reach right now as
  `SKIPPED`, so only what happens from then on goes out.
- Some kinds have no switch (`hasNoSwitch`). Sent where they happen, never owed by `dueEmails`
  (`ALWAYS_SENT_KINDS`): team invitation, found badge, paper submitted, scan problem, account
  changed, team kickoff. Always sent by the sweep (`ALWAYS_AUTOMATIC_KINDS`): an announcement's
  mail, decided per announcement. Only their texts are the conference's to change.

## Reminders

Reminders (application, payment, postal, open issues, CHASE intro, phone ready, survey) are due in a
window before their date, cut into rounds of `REMINDER_REPEAT_DAYS` (3); each round has its own log
key, and only the current round is owed, so switching a kind on sends one reminder, not one per
missed round. A reminder waits while the person got another automatic one in the last
`REMINDER_GAP_DAYS` (2), unless its window closes before; mails that report something are never
held back.

## Bundles

Kinds a person can owe several of at once (a member joined, a student linked, a paperwork problem,
a survey) go out as **one** mail naming them all, each keeping its own log row
(`emailBundles.ts`).

## Texts, languages and footers

Every kind is one template (`NotificationEmail.svelte`) with its own subject, heading and body. A
conference's own text per kind and language (`conference_email_text`) stores only the fields the
team changed; a null field follows the default. The footer per language
(`conference_email_footer`) goes under every mail. Mails are rendered in the **recipient's**
language (`user.locale`, `runWithLocale`); pass enums to the templates, never translated labels.

## Pacing

Each conference sends at most `conference.emailsPerSecond` (default 30, up to 1000). Every send
reserves the conference's next slot; the slots live in Redis so all sweeps on all instances share
them, and in memory while Redis is away.

## Adding a kind

1. The value in `email_kind` (a migration) and its description in `#lib/helpers/emailKinds.ts`
   (group, and whether it is a reminder, bundled, CHASE-only).
2. Default texts in `#lib/helpers/emailTemplates.ts` and their translations.
3. The rule in `dueEmails` and its predicate in `emailCandidates`, with tests for both.
4. What the snapshot must read for it, if anything new.
5. The data export registry and the MCP classification for anything new on the log.
