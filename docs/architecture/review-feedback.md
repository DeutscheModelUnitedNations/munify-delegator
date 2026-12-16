# Review feedback (helpfulness survey)

Authors rate, in one click, how helpful a review of their paper was. The team sees the results on
the statistics page: overall figures, how far reviewers differ, and breakdowns. No figure names a
reviewer, and nothing can tell who rated what.

## Pieces

| Where                                                       | What                                                                                          |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `review_feedback` (`schema/papers.ts`)                      | One rating: conference, `reviewer_id`, `rating` 1–5, `tags`, review outcome, paper type, week |
| `review_feedback_receipt`                                   | `paper_review_id` only: this review was rated (prevents a second vote)                        |
| `conference.review_feedback_survey`                         | The switch (on by default; Settings → Status & features)                                      |
| `#api/handlers/reviewFeedback/`                             | `rateReview`, `addReviewFeedbackTags`, `reviewFeedbackStatistics`                             |
| `reviewFeedbackStatistics.ts`                               | Pure statistics: summary, `partitionOf`, `reviewerSpreadOf`, `reviewerEffectOf` (unit tested) |
| `#lib/helpers/reviewFeedback.ts`, `reviewFeedbackLabels.ts` | Tags, scale, thresholds, `weekOf`, the reviewer effect's bands, labels                        |
| `paperhub/[paperId]/ReviewHelpfulnessSurvey.svelte`         | The question under a review (`Paperreview.helpfulnessFeedback`)                               |
| `team/stats/widgets/ReviewFeedbackStats.svelte`             | Chapter "How helpful is the feedback?" on Statistics → Papers (+ `ReviewerSpreadCard.svelte`) |

## Anonymity

- **For the author**: a rating row names no review, paper, delegation or author. It keeps only the
  conference, the reviewer, the outcome (`ACCEPTED`/`CHANGES_REQUESTED`), the paper type and the
  **week** (Monday), never a timestamp, so it cannot be joined back by time against `paper_review`.
  The receipt names the review but holds no value, and the two share no key. In a conference
  with very few ratings, someone reading the database can still pair them up (one receipt, one
  rating; or a reviewer's only review and their only rating), so database access stays with system
  admins.
- **For the reviewer**: `reviewer_id` is a real foreign key (`set null` when the account is
  deleted), kept to measure how far reviewers differ. No page, field or MCP tool answers it: the
  table's abilities are system admins only, `reviewFeedbackStatistics` gives only figures over
  several reviewers. A reviewer's GDPR export contains the ratings about them, without authors
  and without the ratings' ids.
- The author never reads the value back (`RATED` only). Rating is final: no update, no delete.
  Tags can be added once, right after the rating (`cardinality(tags) = 0`), by the same author:
  `addReviewFeedbackTags` takes the rating's id and the review, and changes only a rating of that
  review's conference and reviewer, once the review was rated (`ratingScopeOfReview`).
- Rating is refused while impersonating and over MCP (`inPersonRater`): only the author in person.

## Who may

- **Rate**: an author of the paper (`callerFacts.authoredPapers`), in person, for a review with
  feedback (`ACCEPTED`, `CHANGES_REQUESTED`; never `NOT_REVIEWED`), while the conference's switch is
  on. Otherwise CONFLICT (state) or NOT_FOUND (not their review). Switching the survey announces
  every review of the conference, so open pages show or drop the question.
- **Read the statistics**: whoever may read the statistics page (`assertCanReadStatistics`, the
  whole team).

## Statistics

`reviewFeedbackStatisticsOf` (pure):

- **Overall** (from `REVIEW_FEEDBACK_MIN_COUNT` = 3 ratings): average, median, sample standard
  deviation, lower and upper quartile (linear interpolation), distribution, tags.
- **Response rate**: `ratedReviews` of `rateableReviews`, both counted over the reviews that
  still exist (receipts of accepted or changes-requested reviews). Not the number of ratings:
  a deleted paper takes its review and receipt along but leaves its anonymous rating.
- **Between reviewers** (`reviewerSpreadOf`): only reviewers with at least 3 ratings count, shown
  once there are at least 3 of them: standard deviation of their averages, lowest and highest
  average, a histogram of the averages in half points, and the **reviewer effect**, ICC(1) of the
  ratings grouped by reviewer (one-way random effects, unequal group sizes, clamped to 0..1): the
  share of the variance that lies between reviewers. Bands for the text: below 5 % uniform, below
  15 % moderate, otherwise strong (`reviewerEffectBand`). Ratings of deleted accounts count
  overall but not here.
- **Breakdowns** by outcome, paper type and week (`partitionOf`): a group shows its average and
  distribution from 3 ratings of 2 reviewers on; then shown groups are hidden, smallest first,
  until the hidden ones together pass the same bar, since the overall figures minus the shown
  groups would give them away. Counts always stay. The weeks are a table (every week's count, the
  average where shown), with a line chart above it from two shown weeks on.

## Seed

`seed-dev/reviewFeedback.ts`, plan flag `with.reviewFeedback` (the preparation conference): crowd
delegations get reviewed papers (`addReviewedCrowdPapers`) and ~85% of their reviews are rated
around a per-reviewer mean, so the spread between reviewers shows. `dev-delegate` keeps one rated
and one open review.
