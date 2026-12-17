# MCP server for AI assistants

DELEGATOR serves an [MCP](https://modelcontextprotocol.io) server at `/mcp`, so a conference's team
can work with an AI assistant (Claude, ChatGPT, …) instead of downloading data to paste into
one. An assistant acts with the account of whoever connects it, with exactly that person's rights,
and **personal data never reaches it**.

## What an assistant sees

- **Only conferences that switched it on.** Project management does that per conference, on the
  team page _KI-Protokoll_ (`team/ai-log`, with the conference's log of every call) or in its list
  on the personal page _KI-Zugang_ (`my-account/ai-access`). That page is every team member's and
  system admin's: the server address, the conferences their assistant is about
  (`myAiAssistantConferences`) and what their own assistant did. Only the conference's team can
  connect; a system admin counts as holding every team role there, and has
  no reach beyond such conferences.
- **No personal data.** Names, contact details, address lines, birthdays, gender, pronouns, diet,
  emergency contacts, codes and tokens, and every free text written by or about people (care notes,
  motivation, sighting notes, review comments) read `[redacted]`; `null` stays `null`. The one
  exception: a review's text as `maskedComments`, with its reviewer's names masked best effort (see "Paper
  reviews" below). Visible are
  ids, statuses, roles and seats, the minor flag, school, city and country, papers and
  resolutions, and a school's address (the institution's, not a person's). Counts by gender or diet leave out groups smaller than five (the statistics read
  `<5` there), and are counted only alone or with each other, never together with a status, school,
  city, country, committee or role, which an assistant knows per person.
- **No lookups by personal data.** Filtering, sorting or searching by a redacted field is refused
  before anything runs, as are lookups by name, entry code or email.
- **No personal data in.** Tools never take names, contact details or notes about people.

The rules live in `src/api/mcp/` (see CLAUDE.md, "MCP server"). How the team uses it is in the user manual,
`docs/*/user-manual/team/ai-access.md`.

## Tools

| Tool                                                | What it does                                                          |
| --------------------------------------------------- | --------------------------------------------------------------------- |
| `whoami`                                            | The conferences the caller can work in, with their team roles         |
| `team_todo`                                         | What waits for the caller, as the team's overview shows it            |
| `participant_overview`                              | Participants with their paperwork, filtered and paged, plus a summary |
| `participant_counts`                                | Participants counted by up to three attributes                        |
| `conference_statistics`                             | The statistics dashboard by blocks, only aggregates                   |
| `assignment_overview`                               | Seats and holders per role, warnings, a page of the applications      |
| `paper_queue`                                       | Papers waiting for a review, longest waiting first, with own drafts   |
| `paper_reviews`                                     | A paper's versions with their reviews, texts with names masked        |
| `review_snippets`                                   | The caller's review snippets they let AI assistants read, as Markdown |
| `agenda_item_context`                               | An agenda item's points for discussion and published committee text   |
| `agenda_item_papers`                                | An agenda item's readable papers, placed by region, texts on request  |
| `graphql_query` / `graphql_schema`                  | Any read-only query, and the schema with redacted fields marked       |
| `search_manual` / `read_manual`                     | Search the user manual, and read a page or section as Markdown        |
| `find_page`                                         | The team page where something is done, if the caller may open it      |
| `read_skill`                                        | A file of an offered skill, for clients without MCP skills support    |
| `createCommittee`, `assignDelegation`, … (about 73) | The mutations that opted in, one tool each                            |

Saved views of the team's tables (`createTableView`, `updateTableView`, `copyTableView`,
`setTableViewDefault`, `deleteTableView`) are shared views only, and the state an assistant
writes filters, sorts and groups only by columns without personal data
(`src/api/mcp/viewStateGuard.ts`).

Changes that reach people outside the team (the conference's stage, unlocking
payments, distributing a survey, publishing an announcement) answer with a preview first and run
only when called again with `confirm: true`.

Announcements can be written, changed, duplicated, published, taken back and mailed again
(`createAnnouncement`, `updateAnnouncement`, `duplicateAnnouncement`, `publishAnnouncement`,
`withdrawAnnouncement`, `renotifyAnnouncement`, `sendAnnouncementTestMail`). An assistant creates
drafts freely; changing, publishing, taking back and mailing again preview first. Deleting an
announcement stays in the app.

Paper reviews are prepared, never sent: `upsertPaperReviewDraft` writes the caller's review draft
of a paper (Markdown in: paragraphs, bold, italic, lists, headings and `> quotes`, taken
literally) and answers a link to the paper's review editor and the quotes the paper's latest
version does not contain word for word; `deletePaperReviewDraft` removes it, and
`myPaperReviewDraft` / `myPaperReviewDrafts` read it back. A draft reaches nobody but its
reviewer. Sending the review is only possible in the app: no tool sends one or changes a paper's
status. Once the reviewer edited the draft in the app, both tools refuse (CONFLICT) unless called
with `overwriteAppEdits: true`. The server does not check that the reviewer agreed, so the
assistant sets it only after asking. A replacement makes the draft the assistant's again: later
changes need no flag until the reviewer edits it in the app once more. When another reviewer has a
draft of the paper's current version and the caller has none yet, `upsertPaperReviewDraft` refuses
(CONFLICT, naming nobody, times to the hour) until called with `alongsideOtherDrafts: true`, which
the assistant sets only after asking.

A draft may propose **No review** (`statusAfter: NOT_REVIEWED`) with `noReviewReason` (and
`duplicateOfPaperId` for `DUPLICATE`, a paper of the same delegation); the reviewer still sends it
in the app. `paper_queue` shows the reason of a paper's latest review only (null once an ordinary
review followed); `paper_reviews` shows every review with its reason.

The preparation guide (`docs/plans/guide.md`) is written over MCP as well, so an assistant can
move the old guide.dmun.de in. `graphql_query` reads pages (`guideLibrary`, `guidePage` with
`draftMarkdown` and `versions { markdown }`) and sidebars (`guideOutlineOf`); `createGuidePage` and
`updateGuidePageDraft` take Markdown (preferred) or TipTap JSON, and refuse (CONFLICT) Markdown
that would drop callouts, toggles, buttons or embeds unless `replaceRichBlocks: true`;
`setGuidePageScope` and `ensureGuidePageOf` (committee and agenda item pages) change pages.

The sidebar changes one step at a time, so an assistant does not rewrite JSON it only read:
`addGuideSection`, `updateGuideSection`, `removeGuideSection`, `moveGuideSection` (a section, the
committee template or the topic overview, among the blocks), `addGuideEntry`, `updateGuideEntry`, `moveGuideEntry`
(also into the template), `removeGuideEntry`, `setGuideTemplate`, `moveGuideTemplateSlot` and
`setGuideTopicOverview` (one section with every committee's page and topics, for non-state
actors, supervisors and chosen custom roles; never delegates).
Sections are named by id, entries by section and page, never by index, so another person's change
in between does not hit the wrong entry (a page listed twice in one section is found as its first
entry). `updateGuideOutlineDraft` still replaces the whole draft. Each of them answers the draft
and its `draftUpdatedAt`; passed back as `expectedDraftUpdatedAt`, a draft changed since (in the
app, by someone else) is left alone (CONFLICT), and the app's autosave checks the same way.

The workspace's views read as the team sees them: `guideVisibility` (who sees which section),
`guideCommitteeMatrix` (the committee template against the committees, with missing pages and
progress) and `guidePendingChanges` (pages waiting to be published, whether the sidebar changed).
`publishGuidePage`, `publishGuideOutline` and `publishGuideChanges` (the pending pages, then the
sidebar, like "publish changes" in the app) reach participants and preview first (read
`guidePendingChanges` and `guidePagePublishPreview` for the conferences a page reaches).
`importGuideFile` downloads an image or PDF from the allowed hosts (`GUIDE_IMPORT_HOSTS`, by
default guide.dmun.de and cdn.dmun.de) and answers its id for `file:<id>` in a page. Deleting
pages and restoring sidebar versions stay in the app.

### What waits

`team_todo` (`src/api/mcp/teamTodo.ts`) answers what the team's overview shows waiting
(`#lib/data/teamWaiting`, shared with the overview): possible duplicates, school merges, post
possibly lost, the waiting list, failed and due mails (without the kinds sent automatically),
announcement drafts, papers waiting for a review and agenda items asking for review help, each with
its count, label and the URL of its page, in the overview's order, nothing that is zero and nothing
on a page the caller may not open. One query asks for exactly those (built per caller, so it never
names a field they cannot read). Unread messages and reported chats are left out: an assistant does
not read the messages area.

### Statistics

`conference_statistics` (`src/api/mcp/conferenceStatistics.ts`, any team role) answers the team's
statistics dashboard (`getConferenceStatistics`) by blocks: overview, timeline, seats, people,
dietAndGender, formalities, papers, messages, with the dashboard's registration filter. Messages
are counts from the message statistics (no text, author or chat; by inbox and committee 1–4 read
null with `fewerThanFive`). Its query is built
from the schema: every field of the chosen blocks the classification does not redact, walking
nested objects as the redaction does, so a new figure reaches assistants without a change here. The
answer goes through the redaction like any other, so counts by gender and diet read `<5` for small
groups. Where people live by postal area (`addresses`) is not offered. A test fails when the
dashboard gains a block no assistant block covers.

### Paper queue

`paper_queue` (`src/api/mcp/paperQueue.ts`, `reviewPapers`) lists the papers waiting for a review
(`SUBMITTED`, or `REVISED` after one), the longest waiting first (since their latest version): each
with committee, agenda item, role, version, reviews so far, the caller's own review draft and its
link in the paper hub, plus the papers by status and the waiting ones by committee. It reads what
the paper hub reads (`findPapersGroupedByCommittee`, `findIntroductionPapers`,
`myPaperReviewDrafts`), so the read ability decides which papers it lists. Filters: committee,
agenda item, type, status, role (alpha-3 code or name), without the caller's draft, without other
reviewers' drafts. `othersWorkingOnIt` lists the other reviewers' drafts of the current version
(`reviewDraftsInProgress`): since when and last changed, to the hour; names are redacted and the
origin is never answered. Each paper
names its `lastReview` (version, date, status given; no text), so a resubmission is told apart. It
is how the papierkorrektur skill finds "the next position paper in the SR".

### Review snippets

A reviewer's snippets (`reviewer_snippet`) reach their own assistant only where they switched
`aiReadable` on, per snippet in the app (off by default), and only while the tool call's conference
is one where they review papers (`assistantSnippets` in `reviewerSnippetPermissions.ts`); the
others do not exist for it, names included. `review_snippets` (`src/api/mcp/reviewSnippets.ts`)
answers them as Markdown (`Reviewersnippet.markdown`; the editor JSON stays redacted) with their
`{{placeholders}}`. `createReviewerSnippet` and `updateReviewerSnippet` take `markdown` over MCP:
what an assistant creates is `aiReadable`, it updates only readable ones, it never deletes one,
and `aiReadable` is an app-only argument (`appOnlyArguments` in `mcpTool`, refused with FORBIDDEN
should an assistant send it anyway). Which snippet is a closing or a standard paragraph is the
snippet's name; the papierkorrektur skill reads one named "Signatur"/"Grußformel" as its closing.

### Paper reviews

`paper_reviews` (`src/api/mcp/paperReviews.ts`) answers a paper's versions oldest first, each with
its reviews: date, status before and after, `byYou`, `publishedAs` (the team name it went out
under) and the text as Markdown. An assistant can read it before reviewing a resubmission (the papierkorrektur skill does not ask for it yet), to check
the new version against what was asked for. Reviews of other papers are read with `graphql_query`.

The text is `Paperreview.maskedComments` (`#api/handlers/paperReview/reviewNameMask.ts`): `comments`
with the names its reviewer greets or signs with replaced by `[redacted]`, computed per request
from the reviewer's profile (given, family and preferred name) and `anonymousName`, which never
leave the server. Matching is best effort and leans to masking too much: each name part alone,
case, accents and umlaut spellings ignored, possessives, edit distance 1 (from 5 letters) or 2
(from 8) for capitalised words, initials (`A.` next to a name, `AM`, `A.M.`), and unknown middle
names (a capitalised word between masked words, before a masked family name, or after a masked
given name at a line's end). It fails closed: without a stored name or for a text that is no
document the field reads `[redacted]` as a whole and the tool answers `textWithheld`. Names of
others the reviewer typed (delegates, colleagues) are not masked, by the owner's decision; the
manual says so. `comments` and `anonymousName` stay redacted.

### Agenda item papers

`agenda_item_papers` (`src/api/mcp/agendaItemPapers.ts`) lists the papers delegates can read on an
agenda item: every submitted one (no drafts), position and working papers alike, the paper hub's
"conference papers". Each comes with its role, the role's UN regional group, region and subregion
(`@deutschemodelunitednations/world-countries`), its status and version, `readUrl` (the
participant view `paperhub/view/<id>`, fit to quote in feedback) and `reviewUrl`. With `relatedTo`
(the paper being reviewed) that paper is left out and every other one carries `relation`:
`neighbour` (shared border), `sameSubregion` or `sameRegionalGroup`, the closest first. Texts
(plain, as the diff viewer extracts them) come only for the up to ten papers named in `textOf`, so
an assistant lists first and reads the candidates second. `messagingEnabled` says whether
delegations can write each other in the app. The paper correction skill uses it to point a
delegation at others with a clearly shared position; blocs and non-state actors are the
assistant's judgement. It reads through the caller's abilities like every task tool.

### Agenda item context

`agenda_item_context` (`reviewPapers` or `editGuide`) is what a paper is judged against: the
agenda item, its `discussionPoints` and its published committee text (`agendaItemCommitteeText`:
the published version of its guide page as Markdown, placeholders filled but `{{Diskussionspunkte}}`
left, with a short-lived PDF link; null while nothing is published). An agenda item without points
of its own gets those its committee text lists under "Punkte zur Diskussion" (pages taken over from
the old guide); `discussionPointsSource` says which (`agendaItem`, `committeeText`, `none`). The
points are set with `create`/`updateAgendaItem` or `setAgendaItemDiscussionPoints` (which guide
editors may call too).

### Schools

An assistant tidies up the schools of its conference's people (participant care): it reads them
with `graphql_query` (`schools`, `searchSchools`, `schoolSuggestions`, the conference's `schools`),
looks up addresses itself and writes them with `updateSchool` (name, address, country, website,
whether it is an Auslandsschule). Similar names are grouped by `analyzeSchoolSuggestions`;
`mergeSchools` folds duplicates into one (preview first: it cannot be undone and changes the
school people of every conference see) and `dismissSchoolSuggestion` marks a group as no
duplicates. A school's contact person and the team's notes may name people: they read
`[redacted]` and no tool writes them. A merge still carries them over to the remaining school.

### Links into the app

An assistant knows people only as ids, so the answers link them: every row of
`participant_overview` has the `url` of the person's card (`team/user/<userId>`), every
application in `assignment_overview` (and each required one without a seat) the `url` of the
sighting at it (`team/assignment/sighting?application=<id>`). `createAppLinks`
(`src/api/mcp/appLinks.ts`) builds them with `resolve`, so a renamed route breaks the typecheck;
the server's instructions name the same paths (`LINK_PATTERNS`, checked by `appLinks.test.ts`) for
ids an assistant reads with `graphql_query`, papers and schools included. A link carries nothing
the id does not: the app shows the user what their own roles allow.

### The user manual

`search_manual` and `read_manual` (`src/api/mcp/manual.ts`, bound in `manualContent.ts`) give an
assistant the user manual (`docs/{de,en}/user-manual`, the pages of `#lib/docs/nav`), so it
answers how-to questions from it and links the user to the sections it read, including where in
the app to do what no tool does. The manual is public and holds nothing about anyone: the tools
take no conference and are not in a conference's log.

Pages are split at their `##`/`###` headings into sections whose ids are the ones the rendered page
uses (`{#id}` or the generated one, so links land), indexed once per locale and searched with BM25:
headings weigh three times, umlauts are spelled out, a query word also matches its longer and
shorter forms and compounds (weaker, and never weighing more than the word asked for), and sections
matching more of the query's words rank higher. Answers are sections with a snippet and an absolute
link; `read_manual` without a page gives the table of contents, with a page the whole page, with a
section that section and its subsections. The Markdown an assistant reads has absolute links,
screenshots as their description and admonitions as quotes. A page missing in English comes in
German. `manual.test.ts` checks the section ids against the real manual.

### Finding a team page

`find_page` (`src/api/mcp/teamPages.ts`) answers where in the team area something is done, so an
assistant sends the user to the app for what no tool does (or should do). It reads the registry
the navigation, command palette and route guard read (`#lib/data/teamRoutes`): title, navigation
section, path, and the manual section its help button opens (`#lib/docs/routeHelp`; the paper
hub's is the team's page instead). It searches titles, the palette's keywords and descriptions the
way `search_manual` matches words. With a `conferenceId` it answers the pages' URLs there and
whether the caller may open each (`mayOpenTeamRoute` with their team roles; the paper hub with the
reviewing roles), and is logged in that conference; without one it answers paths and is not
logged.

The server offers skills, instructions for whole tasks, through the MCP skills extension
(SEP-2640, `@modelcontextprotocol/server/ext/skills`; resources `skill://<name>/…`), and names them
in its instructions so an assistant suggests one when a request matches. Clients that do not load
skills read them with `read_skill`. `SKILL_REPOSITORIES` in `src/api/mcp/skills.ts` lists them;
today `papierkorrektur` from the public repository `DeutscheModelUnitedNations/papierkorrektur-skill`.

They are read from GitHub, not bundled: the ref is resolved to a commit (`api.github.com`), and
the listing and every file are read at that commit (files from `raw.githubusercontent.com`), so
a change in the skill's repository reaches assistants without a release. The first MCP request
after start waits for the read (at most 10 s for the whole read). A copy goes stale after an hour
(five minutes after a failure); the first request after that still gets it and starts reading
the skill again in the background, and requests after that read get the new copy. A skill GitHub
does not deliver, or delivers broken (checked strictly before it replaces anything), keeps its
last good copy; one never read is left out, and the server works without it. Links to
`https://delegator.munify.cloud` in text files point at the origin of `MCP_RESOURCE` instead, so
staging and local instances link to themselves. The skills are the same for everyone: they hold
no data, and what they make an assistant do runs with the caller's rights like any other call.

## Setting it up

1. **Logto: an API resource for the MCP server.** Create an API resource whose indicator is the
   public URL of `/mcp`, e.g. `https://delegator.example.org/mcp`. Access tokens for it must be
   JWTs (Logto's default for API resources). For a system admin to be recognised as such, the role
   claim the app reads (`OIDC_ROLE_CLAIM`) has to be in that token too, e.g. with a custom JWT
   claim; without it admins act with their team roles only.
2. **Logto: letting MCP clients register.** MCP clients register themselves with the authorization
   server: by a client ID metadata document (`client_id_metadata_document_supported` in the
   provider's metadata) or by dynamic client registration (`registration_endpoint`). Check
   `https://<logto>/oidc/.well-known/openid-configuration` for either. If Logto offers neither,
   create a third-party application per client in Logto (redirect URI as the client documents
   it, e.g. `https://claude.ai/api/mcp/auth_callback`) and enter its client id in the client's
   advanced connector settings.
3. **The app:** set `MCP_RESOURCE` to the same URL (and optionally `MCP_SCOPES` to the scopes
   defined on the resource). Unset, `/mcp` answers 404.
4. **Per person:** _KI-Zugang_ shows the address with a guide per common client (Claude, ChatGPT,
   Le Chat, Claude Code, Codex, Gemini CLI, VS Code, Cursor, generic; `mcpClientGuides.ts` in
   `#lib/components/aiAccess/`), commands and configurations with the address filled in.
5. **Per conference:** project management switches it on under _KI-Protokoll_ or on its
   personal page _KI-Zugang_.

A client then finds everything on its own: `/mcp` answers a request without token with a 401
naming `/.well-known/oauth-protected-resource/mcp`, which names Logto as authorization server.

## Locally

oidc-mock has no client registration, so connect a client with a token instead:

```bash
bun run --silent mcp:token dev-team-pm
```

```bash
claude mcp add --transport http delegator http://localhost:5173/mcp --header "Authorization: Bearer $(bun run --silent mcp:token dev-team-pm)"
```

Set `MCP_RESOURCE=http://localhost:5173/mcp` in `.env`, and switch a conference on
(`my-account/ai-access` or `team/ai-log` as `dev-team-pm`). Tokens last an hour. Start the dev server with `DEV_HTTP=1`
(`DEV_HTTP=1 bun run dev`): it serves HTTPS with a self-signed certificate otherwise
(`vite.config.ts`), which MCP clients refuse.
