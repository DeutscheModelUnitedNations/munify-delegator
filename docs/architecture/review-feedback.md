# Review feedback (helpfulness survey)

Authors rate, in one click, how helpful a review of their paper was. Project management and
content leads see the results per conference, per reviewer pseudonym, without learning who rated
what or who a pseudonym stands for.

## Pieces

| Where                                                       | What                                                                                           |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `review_feedback` (`schema/papers.ts`)                      | One rating: conference, `reviewer_key`, `rating` 1–5, `tags`, review outcome, paper type, week |
| `review_feedback_receipt`                                   | `paper_review_id` only: this review was rated (prevents a second vote)                         |
| `conference.review_feedback_survey`                         | The switch (on by default; Settings → Status & features)                                       |
| `#api/handlers/reviewFeedback/`                             | `rateReview`, `addReviewFeedbackTags`, `reviewFeedbackStatistics`                              |
| `reviewerKey.ts`                                            | `reviewerKeyOf` (HMAC), `reviewerCodeOf` (`R-XXXXXX`), `weekOf` (Monday, UTC)                  |
| `#lib/helpers/reviewFeedback.ts`, `reviewFeedbackLabels.ts` | Tags, scale, threshold (`REVIEW_FEEDBACK_MIN_COUNT` = 3), labels                               |
| `paperhub/[paperId]/ReviewHelpfulnessSurvey.svelte`         | The question under a review (`Paperreview.helpfulnessFeedback`)                                |
| `team/stats/widgets/ReviewFeedbackStats.svelte`             | Chapter "How helpful is the feedback?" on Statistics → Papers                                  |

## Anonymity

- A rating row names **no review, paper, delegation or author**. It keeps only what the statistics
  need: the conference, the outcome (`ACCEPTED`/`CHANGES_REQUESTED`), the paper type and the
  **week** (Monday), never a timestamp, so it cannot be joined back by time against `paper_review`.
- The reviewer is `reviewer_key` = HMAC-SHA256 over `conferenceId:reviewerId`, keyed with a key
  derived from `CERTIFICATE_SECRET` (label `review-feedback`). Stable within a conference,
  different across conferences, not reversible without the secret. Shown as `R-` + 6 hex
  characters. Whoever holds the secret and the list of team members could recompute it; nobody in
  the app can.
- The receipt row marks a review as rated so the author is asked once. It holds no value, so it
  links nothing; the rating and the receipt are written in one transaction but share no key.
- The author never reads the value back (`RATED` only). Rating is final: no update, no delete.
  Tags can be added once, right after the rating (`cardinality(tags) = 0`), by the same author.
- Rating is refused while impersonating and over MCP (`inPersonRater`): only the author in person.
- Abilities on both tables are system admins only; nothing reads them through the generic queries.
  The GDPR export leaves `review_feedback` out (it is about no one identifiable) and exports the
  author's receipts.

## Who may

- **Rate**: an author of the paper (`callerFacts.authoredPapers`), in person, for a review with
  feedback (`ACCEPTED`, `CHANGES_REQUESTED`; never `NOT_REVIEWED`), while the conference's switch is
  on. Otherwise CONFLICT (state) or NOT_FOUND (not their review).
- **Read the statistics**: team permission `readReviewFeedback` (project management, content lead).
  Reviewers themselves do not see their own figures.

## Statistics

`reviewFeedbackStatisticsOf` (pure, unit tested) groups the rows: overall, tags, per reviewer key
(average, distribution, top tags), by outcome, by paper type, by week; plus the response rate
(ratings / rateable reviews). A group with fewer than 3 ratings shows only its count; a breakdown
(outcome, type, week) also needs ratings from at least 2 reviewers, so it cannot single one out.

## Seed

`seed-dev/reviewFeedback.ts`, plan flag `with.reviewFeedback` (the preparation conference): crowd
delegations get reviewed papers (`addReviewedCrowdPapers`) and ~85% of their reviews are rated
around a per-reviewer mean. `dev-delegate` keeps one rated and one open review.
