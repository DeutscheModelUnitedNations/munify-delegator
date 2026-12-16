import {
	snakeCase,
	pgEnum,
	text,
	timestamp,
	jsonb,
	integer,
	index,
	uniqueIndex,
	check,
	boolean,
	date
} from 'drizzle-orm/pg-core';
import { nanoid } from '../../../lib/helpers/nanoid';
import { REVIEW_FEEDBACK_TAGS } from '../../../lib/helpers/reviewFeedback';
import { sql } from 'drizzle-orm';
import { defaultIdAndCreatedAt, defaultIdAndTimestamps } from './helpers';
import { fileRef } from './storedFile';
import { user, userRef } from './users';
import { conferenceRef } from './conference';
import { committee, committeeAgendaItem } from './committees';
import { delegation } from './application';
import { participantRef } from './participants';

/** Papers, their versions and reviews, and resolutions. */

export const paperStatus = pgEnum('paper_status', [
	'SUBMITTED',
	'CHANGES_REQUESTED',
	'ACCEPTED',
	'DRAFT',
	'REVISED',
	/** Sent back without feedback, for a reason (`paperNoReviewReason`); see `docs/plans/paper-no-review.md`. */
	'NOT_REVIEWED'
]);

/**
 * Why a review gave no feedback (`statusAfter: NOT_REVIEWED`). Each has a standard text the
 * participants read (`#lib/helpers/noReviewReasons`).
 */
export const paperNoReviewReason = pgEnum('paper_no_review_reason', [
	'DUPLICATE',
	'WRONG_AGENDA_ITEM',
	'WRONG_PAPER_TYPE',
	'NOT_REVIEWABLE',
	'DIPLOMATIC_CODE',
	'OTHER'
]);

export const paperType = pgEnum('paper_type', [
	'POSITION_PAPER',
	'WORKING_PAPER',
	'INTRODUCTION_PAPER'
]);

export const paper = snakeCase.table(
	'paper',
	{
		...defaultIdAndTimestamps,
		/** The author's part in the conference: a member of the delegation when they wrote it. */
		authorParticipantId: participantRef(),
		delegationId: text()
			.notNull()
			.references(() => delegation.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		status: paperStatus().default('SUBMITTED').notNull(),
		agendaItemId: text().references(() => committeeAgendaItem.id, {
			onDelete: 'set null',
			onUpdate: 'cascade'
		}),
		type: paperType().notNull(),
		firstSubmittedAt: timestamp({ precision: 3 })
	},
	(table) => [
		index('paper_delegation_id_idx').using('btree', table.delegationId.asc().nullsLast()),
		index('paper_author_participant_id_idx').using(
			'btree',
			table.authorParticipantId.asc().nullsLast()
		)
	]
);

export const paperVersion = snakeCase.table(
	'paper_version',
	{
		...defaultIdAndCreatedAt,
		version: integer().notNull(),
		content: jsonb().default({}).notNull(),
		paperId: text()
			.notNull()
			.references(() => paper.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		status: paperStatus().default('DRAFT').notNull(),
		/**
		 * Saved by someone of the team (a reviewer's edit) rather than the author. Kept apart from
		 * `editedByUserId`, which authors cannot read and which a deleted account clears.
		 */
		editedByTeam: boolean().default(false).notNull(),
		/** Who of the team saved this version; masked for everyone outside the paper team. */
		editedByUserId: text().references(() => user.id, { onDelete: 'set null', onUpdate: 'cascade' })
	},
	(table) => [
		uniqueIndex('paper_version_paper_id_version_key').using(
			'btree',
			table.paperId.asc().nullsLast(),
			table.version.asc().nullsLast()
		)
	]
);

/** The name a review is published under instead of the reviewer's own; `CUSTOM` is `anonymousName`. */
export const paperReviewAnonymousAs = pgEnum('paper_review_anonymous_as', [
	'SECRETARIAT',
	'RESEARCH_SERVICE',
	'CUSTOM'
]);

export const paperReview = snakeCase.table(
	'paper_review',
	{
		...defaultIdAndCreatedAt,
		comments: jsonb().notNull(),
		reviewerId: userRef('restrict'),
		paperVersionId: text()
			.notNull()
			.references(() => paperVersion.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		statusAfter: paperStatus(),
		statusBefore: paperStatus(),
		/** Set, the author reads this name instead of the reviewer's (`reviewerId` is masked). */
		anonymousAs: paperReviewAnonymousAs(),
		/** The name the reviewer typed, exactly when `anonymousAs` is `CUSTOM`. */
		anonymousName: text(),
		/** Why the review gave no feedback, exactly when `statusAfter` is `NOT_REVIEWED`. */
		noReviewReason: paperNoReviewReason(),
		/**
		 * The paper that counts instead, for `noReviewReason: DUPLICATE`: another paper of the same
		 * delegation (trigger `paper_review_duplicate_same_delegation`). Null again once it is deleted.
		 */
		duplicateOfPaperId: text().references(() => paper.id, {
			onDelete: 'set null',
			onUpdate: 'cascade'
		})
	},
	(table) => [
		// compared as text: a value added to the enum cannot be used in the migration adding it
		check(
			'paper_review_anonymous_name_iff_custom',
			sql`(${table.anonymousAs}::text is not distinct from 'CUSTOM') = (${table.anonymousName} is not null)`
		),
		check(
			'paper_review_no_review_reason_iff_not_reviewed',
			sql`(${table.statusAfter}::text is not distinct from 'NOT_REVIEWED') = (${table.noReviewReason} is not null)`
		),
		check(
			'paper_review_duplicate_only_for_duplicate',
			sql`${table.duplicateOfPaperId} is null or ${table.noReviewReason}::text is not distinct from 'DUPLICATE'`
		)
	]
);

/** Where a review draft was written: by an AI assistant over MCP, or by the reviewer in the app. */
export const paperReviewDraftOrigin = pgEnum('paper_review_draft_origin', ['MCP', 'UI']);

/**
 * A review not sent yet: at most one per paper and reviewer, read only by its reviewer. It never
 * reaches the paper's authors, changes no status and counts as no review; submitting the review
 * (`createPaperReview`) deletes it.
 */
export const paperReviewDraft = snakeCase.table(
	'paper_review_draft',
	{
		...defaultIdAndTimestamps,
		paperId: text()
			.notNull()
			.references(() => paper.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		reviewerId: userRef('cascade'),
		/** The version the draft was written for; a newer one makes it stale. */
		paperVersionId: text()
			.notNull()
			.references(() => paperVersion.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
		/** The review editor's document, as a review's `comments`. */
		comments: jsonb().notNull(),
		statusAfter: paperStatus().notNull(),
		/** The reason picked so far for a `NOT_REVIEWED` draft; may still be missing in a draft. */
		noReviewReason: paperNoReviewReason(),
		/** The paper that counts instead, for a `DUPLICATE` draft (see `paperReview`). */
		duplicateOfPaperId: text().references(() => paper.id, {
			onDelete: 'set null',
			onUpdate: 'cascade'
		}),
		/** Who wrote the draft as it was created (or replaced by an assistant). */
		origin: paperReviewDraftOrigin().notNull(),
		/** Who changed it last: an assistant may not silently replace what the reviewer wrote. */
		lastEditedVia: paperReviewDraftOrigin().notNull(),
		/**
		 * When the reviewer began working on the paper: set when the row is created, kept by every
		 * later write. Unlike `createdAt`, an assistant writing the draft again leaves it, so what
		 * other reviewers see (`reviewDraftsInProgress`) says nothing about who wrote the draft.
		 */
		startedAt: timestamp({ precision: 3 })
			.default(sql`CURRENT_TIMESTAMP`)
			.notNull()
	},
	(table) => [
		uniqueIndex('paper_review_draft_paper_id_reviewer_id_key').using(
			'btree',
			table.paperId.asc().nullsLast(),
			table.reviewerId.asc().nullsLast()
		),
		index('paper_review_draft_reviewer_id_idx').using('btree', table.reviewerId.asc().nullsLast()),
		check(
			'paper_review_draft_status_after_verdict',
			sql`${table.statusAfter}::text in ('CHANGES_REQUESTED', 'ACCEPTED', 'NOT_REVIEWED')`
		),
		check(
			'paper_review_draft_no_review_reason_only_not_reviewed',
			sql`${table.noReviewReason} is null or ${table.statusAfter}::text = 'NOT_REVIEWED'`
		),
		check(
			'paper_review_draft_duplicate_only_for_duplicate',
			sql`${table.duplicateOfPaperId} is null or ${table.noReviewReason}::text is not distinct from 'DUPLICATE'`
		)
	]
);

export const reviewerSnippet = snakeCase.table(
	'reviewer_snippet',
	{
		...defaultIdAndTimestamps,
		name: text().notNull(),
		content: jsonb().notNull(),
		userId: userRef('cascade'),
		/**
		 * Whether the owner's AI assistant may read the snippet over MCP (and change it there): off
		 * until the owner switches it on in the app. An assistant never switches it.
		 */
		aiReadable: boolean().notNull().default(false)
	},
	(table) => [
		uniqueIndex('reviewer_snippet_user_id_name_key').using(
			'btree',
			table.userId.asc().nullsLast(),
			table.name.asc().nullsLast()
		)
	]
);

/** An adopted resolution, downloadable on the after-conference screen. */
export const resolution = snakeCase.table('resolution', {
	...defaultIdAndTimestamps,
	/** Shown to participants; the uploaded file's name unless given. */
	title: text().notNull(),
	/** The PDF; downloads keep the name it was uploaded with (`storedFile.fileName`). */
	fileId: fileRef().notNull(),
	conferenceId: conferenceRef('cascade'),
	/** Optional; kept as an untagged resolution when its committee is deleted. */
	committeeId: text().references(() => committee.id, { onDelete: 'set null', onUpdate: 'cascade' }),
	/** The linked CHASE's paper this resolution was adopted as; the link worker keeps it in sync. */
	chasePaperId: text().unique(),
	/** The CHASE snapshot of the adopted text the PDF was rendered from. */
	chaseSnapshotId: text()
});

/**
 * Why a review helped or did not, picked after rating it (`reviewFeedback.tags`). Labels in
 * `#lib/helpers/reviewFeedbackLabels`.
 */
export const reviewFeedbackTag = pgEnum('review_feedback_tag', REVIEW_FEEDBACK_TAGS);

/**
 * How helpful the author of a paper found a review (1 to 5), anonymous for the author
 * (`docs/architecture/review-feedback.md`): no link to the review, the paper or the author. The
 * reviewer is linked (`reviewerId`) only to measure how far reviewers differ; no page or field
 * names them. The week, the review's outcome and the paper's type are all that is kept of the
 * context. `reviewFeedbackReceipt` keeps a review from being rated twice.
 */
export const reviewFeedback = snakeCase.table(
	'review_feedback',
	{
		id: text()
			.$defaultFn(() => nanoid())
			.primaryKey(),
		conferenceId: conferenceRef('cascade'),
		/**
		 * Whose review was rated: for the spread between reviewers only, never shown or answered
		 * (`docs/architecture/review-feedback.md`). Null once the account is gone.
		 */
		reviewerId: text().references(() => user.id, { onDelete: 'set null', onUpdate: 'cascade' }),
		/** 1 (not helpful) to 5 (very helpful). */
		rating: integer().notNull(),
		/** Added once, right after the rating; empty until then. */
		tags: reviewFeedbackTag()
			.array()
			.notNull()
			.default(sql`'{}'::review_feedback_tag[]`),
		/** The review's verdict: ACCEPTED or CHANGES_REQUESTED. */
		reviewOutcome: paperStatus().notNull(),
		paperType: paperType().notNull(),
		/** The Monday of the week it was given: no finer time, so it cannot be matched to a visit. */
		week: date({ mode: 'date' }).notNull()
	},
	(table) => [
		check('review_feedback_rating_range', sql`${table.rating} between 1 and 5`),
		index('review_feedback_conference_id_idx').on(table.conferenceId),
		index('review_feedback_reviewer_id_idx').on(table.reviewerId)
	]
);

/**
 * That a review was rated, and nothing else: which rating is in `reviewFeedback` cannot be told
 * from it. Read only by the paper's author, through `Paperreview.helpfulnessFeedback`.
 */
export const reviewFeedbackReceipt = snakeCase.table('review_feedback_receipt', {
	paperReviewId: text()
		.primaryKey()
		.references(() => paperReview.id, { onDelete: 'cascade', onUpdate: 'cascade' })
});
