# "No review": a third review outcome for papers

Besides **Changes requested** and **Accepted**, a reviewer can send a paper back with **No
review** (`NOT_REVIEWED`): the paper gets no feedback, and the participants read why (a doublet,
the wrong topic, …). Today a reviewer has to pick one of the two verdicts and explain in the text
that it is not meant as one.

## Status

Built (PR #812). Settled with the product owner:

- A third verdict. Any `reviewPapers` holder gives it; an AI assistant may propose it in a review
  draft (the reviewer sends it in the app, as with every draft). A later ordinary review replaces
  it — there is no separate "undo".
- It always carries a **reason** (fixed list) and a comment in the ordinary review editor.
- The author may submit the same paper again; it then counts as a **new submission**
  (`SUBMITTED`), not as a revision (`REVISED`).
- Wrong topic or wrong type: the author starts a **new paper** in the right place (a paper's agenda
  item and type are fixed at creation). The "you already have a paper on this" warning ignores
  papers with No review.
- Duplicates point to the paper that counts, always one of the **same delegation**.
- Visible to the team, the delegation and its supervisors (with the reason); hidden from everyone
  else, i.e. the other delegations' "conference papers" and `agenda_item_papers`.
- The No review entry stays in the paper's timeline, for the author too.
- Participants get a mail with its own wording, naming the reason.
- Left out of the statistics' totals; counted again once resubmitted.
- UI: the two verdicts stay big; a small square ban button beside them expands into the No review
  panel.

## Reasons

`paper_no_review_reason` enum. Each reason has a standard text (participant-facing, `m.…()`) shown
on the paper, in the timeline and in the mail, above the reviewer's comment.

| Reason              | Standard text (draft)                                                                                                        | Extra                               |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `DUPLICATE`         | You handed this paper in more than once. We only review [the other paper]; this copy gets no feedback.                       | `duplicateOfPaperId` required       |
| `WRONG_AGENDA_ITEM` | This paper was handed in for the wrong topic or committee. Please start a new paper under the right one.                     |                                     |
| `WRONG_PAPER_TYPE`  | This paper was handed in as the wrong kind of paper. Please start a new paper of the right type.                             |                                     |
| `NOT_REVIEWABLE`    | The paper is empty, unfinished or a placeholder. Hand it in again once it is ready.                                          |                                     |
| `DIPLOMATIC_CODE`   | The paper contains content that violates the diplomatic code of conduct. Please revise it respectfully and hand it in again. |                                     |
| `OTHER`             | (none: only the comment)                                                                                                     | discouraged in the picker (warning) |

The comment is **required for every reason** (for `DIPLOMATIC_CODE` and `OTHER` it is the only
place saying what was wrong; for the others it keeps the tone personal). Snippets work as usual.

## 1. Data

- `paper_status` gets `NOT_REVIEWED`. Postgres cannot use an enum value in the migration that adds
  it, so checks compare as text (as `paper_review_draft_status_after_verdict` already does) and the
  migration adds the value first, the checks after.
- `paper_review` and `paper_review_draft` get `noReviewReason` (nullable enum) and
  `duplicateOfPaperId` (nullable, `paper.id`, `on delete set null`).
  - Check on the review: `noReviewReason is not null` ⇔ `statusAfter = 'NOT_REVIEWED'`. On the
    draft only "reason ⇒ `NOT_REVIEWED`": a draft may lack its reason while the reviewer writes,
    sending needs it (argument validation, `complete`).
  - Check on both: `duplicateOfPaperId is not null` ⇒ reason `DUPLICATE`, so deleting the other
    paper (`on delete set null`) never fails; sending a duplicate needs the link (validation).
  - `paper_review_draft_status_after_verdict` admits `NOT_REVIEWED`.
  - Trigger `paper_review_duplicate_same_delegation` (deferred, raises `check_violation`): the
    duplicate is another handed-in paper of the same delegation (not a draft, not sent back
    itself), so the authors can open it; mapped in `databaseRuleError` to a code + message. Also
    refuses pointing a paper at itself.
- Data export registry (`dataExport/registry.ts`): the two new columns.
- No backfill: existing reviews keep null.

## 2. API

- `reviewVerdictSchema` (`paperReviewService.ts`) → `['CHANGES_REQUESTED', 'ACCEPTED',
'NOT_REVIEWED']`, with a refinement: reason required exactly for `NOT_REVIEWED`, duplicate paper
  exactly for `DUPLICATE`, comment non-empty for `NOT_REVIEWED`. Schema kept in the service, unit
  tested. `createPaperReview` and `upsertPaperReviewDraft` take `noReviewReason` and
  `duplicateOfPaperId`.
- **Resubmitting** (`paperSubmissionChanges`, `paperService.ts`): handing in a paper whose newest
  review is `NOT_REVIEWED` makes it `SUBMITTED` (not `REVISED`), also after a draft save in
  between (the newest review decides, not the paper's status); `firstSubmittedAt` stays.
- **Visibility** (`paperPermissions.ts`): `submittedPaperOfSeatConference` excludes
  `NOT_REVIEWED` besides `DRAFT`; the own-delegation, supervisor and team rules stay. Same for the
  CHASE rule (a paper with an earlier accepted version that now has No review is not taken over).
  Delegation members besides the author and supervisors read no reviews otherwise;
  `paperReviewPermissions.ts` lets them read the `NOT_REVIEWED` reviews of the delegation's papers,
  but only that and why (reason, duplicate): reviewer, signature and comment are masked columns, and
  `maskedComments` answers `[redacted]` for them. The history asks for the text only for authors.
  `agenda_item_papers` follows (it reads through the delegates' view; check and test it).
- Paper versions: the version a No review was given to gets status `NOT_REVIEWED`, as with the
  other verdicts.
- `paper_queue` (MCP): a No review paper is not waiting; once resubmitted it is queued as a new
  submission. `paper_reviews` shows the reason (an enum, no personal data).
- MCP `upsertPaperReviewDraft` describes the new verdict and that the reviewer decides.

## 3. Mail

Built as its own kind, `PAPER_NOT_REVIEWED` (own switch and texts, same paging and log as
`PAPER_REVIEWED`, which `NOT_REVIEWED` reviews no longer send): "Your paper was not reviewed", the
reason's standard text (`{reason}`) and the button to the paper. Like `PAPER_REVIEWED` it carries
no review text: the comment and, for `DUPLICATE`, the link to the paper that counts are on the
paper's page. Preview in `emailPreview.ts`.

## 4. Statistics

`statisticsViews.ts` and the paper stats components (`DetailedPaperStats`, supervisor
`DelegationStatsCharts`, team tables): `NOT_REVIEWED` papers are left out of totals and progress
(neither done nor open). Status filters in the paper tables still offer it, so the team can find
them.

## 5. UI

- **`ReviewStatusPicker.svelte`**: the two verdicts big side by side; right of them a square
  button with `ph-prohibit`, tooltip "No review…". Clicking it expands the No review panel and
  collapses the two verdicts to small buttons (clicking one of them goes back):
  - reason select; `OTHER` shown last with a warning ("Use a specific reason if one fits");
  - for `DUPLICATE` a select of the delegation's other handed-in papers (type, agenda item,
    status, version), the ones its authors can open;
  - the standard text of the chosen reason as a preview of what participants read.
  - The send confirmation names the reason.
- Review draft saving (`reviewDraft.ts`, `PaperReviewSection.svelte`) carries reason and
  duplicate.
- Status badge, icon, translations (`enumTranslations`, `enumIcons`, `Status.svelte`,
  `PaperStatusBadges`), sorting (`paperSorting.ts`: with the done ones, after accepted).
- **Paper history** (`PaperHistory.svelte`): the No review entry with the reason and, for
  duplicates, a link, for everyone who reads the review. The statistics timeline
  (`paperTimeline.ts`, `PaperReviewTimeline.svelte`) only counts reviews per week and leaves
  `NOT_REVIEWED` out.
- **Paper page for authors**: a box above the paper with the reason, its standard text and the
  comment; for wrong topic/type a button "Start a new paper" (prefilled delegation).
- **Existing-paper warning** (`paperhub/existingPaper.ts`): `existingPaperWhere` excludes
  `NOT_REVIEWED`, so a second paper on the same topic/type after a No review is not questioned.
- Paperhub overview, supervisor view, user card's papers tab: the new status shows as such.

## 6. Seed, tests, docs

- Seed (`seed-dev/papers.ts`): papers with No review for each reason, one duplicate pair, one
  resubmitted after No review; a `[Participant]` persona that owns one.
- Unit: verdict schema, `paperSubmissionChanges`, `existingPaperWhere`, sorting, timeline,
  statistics views, mail content, `paper_queue`.
- e2e: reviewer gives No review (each branch of the panel, duplicate across delegations refused),
  author sees the reason and resubmits (→ submitted), other delegates no longer see the paper
  (`e2e/authorization/`), supervisor sees it with the reason.
- Manual `docs/de` + `docs/en` (reviewing papers; paperhub for delegates), screenshots; the paper
  review tour mentions the ban button. CLAUDE.md's paper bullets, `docs/mcp.md`.
- The papierkorrektur skill may propose `NOT_REVIEWED` with a reason (separate change in the
  skill).

## Effort

Medium: one PR, roughly 40–60 files. Most of it is carrying the new status through existing
places; the real logic is small — the migration (enum workaround, checks, trigger), the
read rule, the resubmit rule, the mail variant, the statistics exclusion and the picker. The e2e
specs and the manual are a good part of the work.
