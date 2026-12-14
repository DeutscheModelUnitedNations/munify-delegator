# Messages

Chats, inboxes, trusted persons, reports and hiding, write rules, messaging terms. Indexed from
`CLAUDE.md` ("Architecture docs").

- **People of a conference write each other inside the app** (`#api/handlers/chat/`, tables in
  `schema/messages.ts`). The team inboxes and a delegation's own group are open from the
  registration on, for everybody registered; only chats between participants of different
  delegations wait for the conference's switch (`conference.messagingEnabled`, "Nachrichten
  zwischen Delegationen", a feature switch of `updateConference`). A `chat` is `DIRECT` (two seated participants), `DELEGATION`
  (a delegation's group) or `TEAM` (one participant and a team inbox); `chatMessage` is append-only.
  Delegation members and single participants take part, supervisors do not.
- **Participants know each other by role, never by name.** A `ChatContact` (`chatContacts.ts`) is a
  seated person as role, committee and, among several sharing both, a number (`numberContacts`).
  A message names its participant author only by `authorParticipantId`; `authorName` is filled
  where the reader may know it: a team member writing from an inbox, a member of the reader's own
  delegation group, anybody for participant care. `chat.people` (names and accounts) answers
  participant care only. Never expose a user row through a chat relation.
- **Team inboxes are shared** (`chat.inbox`): `PARTICIPANT_CARE`, one per conference, answered by
  the participant care roles; `CHAIR` and `CONSULTANT`, one per committee, answered by whoever holds
  that **committee function** (`teamFunction`, `#api/handlers/teamFunction/`, handed out by
  `manageTeam` on the team members page; in the caller's facts as `teamFunctions`); and
  `TRUSTED_PERSON`, answered by the conference's trusted persons (see below). An inbox reads
  as one (`chat.teamReadAt`); a person's reading is `chatRead` (see "Reading" below). An inbox
  files a settled chat in its **archive** (`chat.teamArchivedAt`, `setChatArchived`, for whoever
  answers the inbox): that reads it and finishes it (`teamStatus` `DONE` unless answered), the list
  hides it until asked, and the next message from either side empties the column (`sendMessage`),
  so the chat is back. The participant is not told (`chat.archived` and
  `teamArchivedAt` answer the team side only). `inboxReaches`
  (`#lib/helpers/chat.ts`) says which inbox and person write each other: participant care anybody
  with a registration, a committee's inboxes the people seated there and those seated without a
  committee.
- **What is written to the trusted persons stays with them.** A trusted person is a team function
  without a committee (`teamFunction.kind = 'TRUSTED_PERSON'`, the switch on top of the functions
  dialog). Participants reach them at any time while messaging is on: all of them together (a
  `TRUSTED_PERSON` chat without `trustedUserId`) or one of them by full name (`trustedUserId`;
  `chatInboxes` names each by their function's id, `trustedPersonId`, never by account, and
  `chat.trustedPersonName` is the label). The shared chat is read by every trusted person of the
  conference, a personal one by that person alone (`trustedChats`, `holdsTrustedInbox`): not by
  participant care, not by a system admin (`adminChats` leaves the inbox out), not by an assistant
  (`callerUserId`). Nobody learns the participant's name there, participant care included
  (`knowsPeopleOf`), and a team chat cannot be reported. `chat.trustedUserId` has no relation on
  purpose and answers only its own person. Anything new that reads chats has to keep this.
- **Every committee and custom role has a group** (`chat.kind` `COMMITTEE` with `committeeId`,
  `ROLE` with `roleId`), opened on first use (`openGroupChat`, one per committee/role by the
  `chat_committee_key` / `chat_role_key` indexes). In it: the people seated there (a delegation
  member's `assignedCommitteeId` under a delegation holding a role; a single participant's custom
  role), once the assignment is released **and** the conference opened the groups
  (`conference.groupChatsEnabled`, its own switch), and the team members holding a function there:
  a committee's `CHAIR`/`CONSULTANT`, a custom role's `ROLE_SUPPORT` ("Betreuung", `teamFunction.roleId`,
  only custom roles: `team_function_role_kind`). The team is in its groups whatever the switch
  says and writes as itself (`side` `TEAM`, by name); participants see each other by role
  (`chat.contacts` lists everybody seated there). The caller's seat is in their facts
  (`groupSeats`); `seatedGroupIds` / `teamGroupIds` / `groupIdsIn` turn it into rules, `chatGroups`
  lists the groups of a conference. Each person reads a group for themselves (`chatRead`, the team
  too: no `teamReadAt`), and anybody in it mutes it for themselves (`chat_mute`, `setChatMuted`):
  no unread count, no mail, no Slack. Groups are chats between participants for everything else:
  reportable by their participants, read by participant care (and a system admin) only under an
  open report, hidden messages masked for everybody in them, the team included. No supervisor,
  no participant care by role.
- **A custom role has an inbox** (`ROLE_SUPPORT`, `chat.roleId`), answered by whoever looks after it,
  reaching the people holding that role once released (`inboxReaches`), whatever the switches say.
- **Who reads a chat** is `chatPermissions.ts`: its parties; for a team chat whoever answers its
  inbox; participant care a chat between participants only while a report is open
  (`chat.underReview`, set by `reportChat`, cleared when the last report is resolved:
  `resolveChatReports` settles all of a chat's at once, with an internal note,
  `chatReport.resolutionNote`). There it gets everybody of the chat by role and name
  (`chat.contacts`, `chat.people`), the members of a delegation's group included, each with the
  settled reports there were before about their chats (`earlierReports`). A system
  admin reads what the team reads, never a private chat. `chatSide` answers how the caller relates
  to a chat (`PARTICIPANT`, `TEAM`, `REVIEW`); `REVIEW` never writes.
- **Participant care hides messages, it never deletes them.** While a report of a chat between
  participants is open, participant care (and a system admin) hides one message
  (`hideChatMessage`) or everything one person wrote into the chat so far (`hideChatMessagesOf`),
  with a reason for the team (`#api/handlers/chat/chatModeration.ts`). Hiding is final and keeps
  the text as evidence: `chatMessage.hiddenAt` / `hiddenById` / `hiddenReason` / `hiddenReportId`
  (the oldest report open then), and the `chat_message_hidden` migration's trigger refuses changing
  a message's text, unhiding it or hiding in a team chat. The parties' read rule is split in two
  (`chatPermissions.ts`): their hidden messages come with `body`, `hiddenReason`, `hiddenById` and
  `hiddenReportId` masked, so they read a placeholder (`ChatBubble`, `lastMessagePreview`) and
  cannot filter or search by the text either. `body` is a nullable field for that reason. Once
  the report is settled and the chat private again, participant care reads what was hidden on the
  report (`chatReport.hiddenMessages`, `SettledReports`); the record goes with the chat when it is
  deleted. Nobody is notified of a hiding.
- **Who may write right now** is `writeRefusal` (`#lib/helpers/chat.ts`, shared with the pages
  through `chat.writeRefusal`): the team is always reached, whatever the switch, the seat or a
  suspension say (participant care and the trusted persons from the registration on, a committee's
  inboxes once the seat there is released, `inboxReaches`). A delegation's group opens with the
  delegation, before it applies, and closes (read only, `NOT_SEATED`) for one the released
  assignment left without a role. Participants of different delegations write each other only
  while the switch is on, once the roles are released, while both hold a seat, neither blocked the
  other (`chatBlock`) and the writer is not suspended (`conferenceParticipant.messagingSuspended`,
  set by participant care, which closes the group too, never the team). The unread-message and
  report mails follow the chats, not the switch. Participants without quick links (registering,
  waiting for the selection, rejected) reach the page through the dashboard's `MessagesEntry`.
- **A participant agrees to the terms before their first message.** The terms of the message
  service are the app's, one YAML file per version with every text in both languages
  (`#api/handlers/messagingTerms/terms/v<version>.yaml`, read by `terms.ts` and checked by the zod
  schema in `messagingTermsDocument.ts`): sections with an id, an icon, a title, a one-sentence
  `summary`, the paragraphs and an optional `callout`, plus the `confirmations` to tick.
  `messagingTerms` answers them in the caller's locale with a `contentHash` of exactly that text.
  `sendChatMessage` refuses a party without an acceptance that holds with `TERMS_NOT_ACCEPTED`
  (`assertAcceptedTerms`); the composer then shows `MessagingTermsModal`, and
  `acceptMessagingTerms` takes the version, revision and hash the reader was shown and every
  confirmation (INVALID_INPUT otherwise) and adds a row to `messaging_terms_acceptance` (version,
  revision, locale, hash, confirmations; one per account, for every conference; never changed). An acceptance
  holds for the current version with every confirmation it asks for (`acceptanceHolds`). The team
  writes without. **Raise `version` (in a new file, keeping the old one) when the terms change in
  meaning**, and everybody is asked again; raise `revision` for wording only. `terms/revisions.json`
  pins each revision's hash, so `terms.test.ts` fails on a text changed without either.
- **Reading is a mark on the chat, never on a message**: up to when somebody read it
  (`chatRead.readAt` per person and chat, `chat.teamReadAt` for an inbox); what came later from the
  other side is unread (`unreadCount`). **The team reads on purpose, never by opening a chat**
  (`readsOnOpening`: only a participant's thread marks itself read), so nothing counts as read
  because somebody only looked, a system admin reading every inbox included. An inbox's chat ends
  with its status (`ChatTeamStatusBar`, `setChatTeamStatus`, for everybody holding the inbox):
  `SEEN` (an answer is still to come), `IN_PROGRESS` (being worked on), `DONE` (finished, no answer
  needed); each reads the chat up to then and notes who said it when (`teamStatusAt`,
  `teamStatusById`, the inbox's only: `teamStatusByName`). An answer settles it as `ANSWERED`
  (`chatAfterMessage`); `DONE` and `ANSWERED` suggest the archive (`suggestsArchive`). A new
  participant message makes the chat unread again and keeps the status, so "in progress" stays in
  the list (`listStatus`) and its filter (`keptByStatus`: all, open, in progress). The participant
  learns only `teamAcknowledgement` (`SEEN`/`IN_PROGRESS` set after their latest message), never
  who. `markChatRead` answers false for an inbox's chat. The team reads a group for itself with a
  plain read check at its end (`ChatThreadEnd`). **Marking unread** (`markChatUnread`) moves the
  mark to just before a message (`unreadFrom`): one given ("unread from here" on a message) or the
  latest the reader did not write (thread header, chat list); for an inbox it clears the status
  too. An open thread then stays unread until its next message (`heldUnreadAt`).
  `markGroupChatsRead` reads every group the caller is in at once (delegation, committee and role
  groups, the team's too, `groupChatsReadBy`). The unread mails and Slack follow the same mark, so
  an inbox is reminded until somebody sets a status or answers. `e2e/messages/read-state.spec.ts`.
- **Mails notify, they do not relay.** Groups are in the unread mail too: participants turn
  groups off on their own (`user.groupMessageNotificationEmails`), the team per function
  (`CHAT_GROUP`, and `ROLE_INBOX` for a role's inbox; `groupTopicsOf`, told once whichever
  function wants it); a muted group sends nothing. `UNREAD_MESSAGES` is an automatic mail like any other (see
  "Automatic emails"): `unreadMessages.ts` finds, for the people of the page the sweep reads (`loadUnreadOfParticipants`, `loadUnreadOfTeam`), the oldest message they have not
  read, and once it has waited `UNREAD_MESSAGE_MAIL_MINUTES` the reader is owed one mail, keyed by
  that message, without the text. A participant turns it off for themselves
  (`user.messageNotificationEmails`); the team chooses per inbox, and hears on Slack too (see
  "Team notifications").
- **The pages** are `dashboard/[conferenceId]/messages` (participants) and `team/messages` (the
  inboxes the caller answers, and the reports for participant care), both built from
  `#lib/components/chat/` (see CLAUDE-UI.md). `WriteToDelegateButton` opens the chat of a team
  inbox with a participant from wherever the team meets them (a paper, the paper tables) and
  attaches the paper to the first message. `e2e/authorization/messages.spec.ts` and `group-chats.spec.ts` pin the rules
  down, `e2e/messages/` the flows; the dev seed's `seed-dev/messages.ts` has every state.
- **The statistics count messages, never read them** (`#api/handlers/statistics/messageStats.ts`,
  the `statistics_message*` materialized views of the `statistics_messages` migration, shown by the
  `Message*` widgets on `team/stats`). Only what participants wrote (`NOT from_team`), hidden ones
  included; no view keeps a text, an author or a trusted person (their inbox is one, whoever a
  chat was written to). The page is open to the whole team, so the breakdowns by inbox and
  committee withhold counts of one to four (`maskCounts`). Further counts are withheld, smallest
  first, while a reader could still pin a withheld one from the total and the bounds withholding
  gives away (one to four, or at least five); committees deleted since the last refresh are masked
  along. Totals, the timeline, the heatmap and the committee network stay exact, so a whole team
  total of one to four still shows what the only inbox written to got. A new figure about chats
  keeps to the same rules.
