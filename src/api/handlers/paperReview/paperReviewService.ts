import { type Transaction, db, schema } from '#api/db/db';
import { assertFindFirstExists, assertFirstEntryExists } from '#api/services/rows';
import { whereRows } from '#api/db/whereRows';
import { m } from '#lib/paraglide/messages';
import { translatePaperStatus } from '#lib/utils/enumTranslations';
import { apiError } from '#api/services/errors';
import { z } from 'zod';
import { isNull } from 'drizzle-orm';
import {
	paperPubsub,
	paperReviewDraftPubsub,
	paperReviewPubsub,
	paperVersionPubsub
} from '#api/pubsub';
import { flagOfRole } from '#api/handlers/flagCollection/flagCollectionService';
import { flagBeforeReview, unlockedPieceOf } from './flagPieces';
import { createNameMatcher, maskReviewDocument } from './reviewNameMask';
import { hearsOfReviewedPapers } from '#lib/helpers/reviewedPapers';
import { hasTextContent } from '#lib/helpers/tiptapText';
import { markdownToReviewDocument } from '#api/handlers/paperReviewDraft/reviewMarkdown';
import { announcePaperChange } from '#api/handlers/paper/paperSubmissionNotice';

type PaperStatus = (typeof schema.paper.$inferSelect)['status'];
export type NoReviewReason = NonNullable<
	(typeof schema.paperReview.$inferSelect)['noReviewReason']
>;

/**
 * A paper can be reviewed once it is out: drafts are the author's alone. One sent back without a
 * review can be reviewed again, which replaces that verdict.
 */
const REVIEWABLE_STATUSES: readonly PaperStatus[] = [
	'SUBMITTED',
	'REVISED',
	'CHANGES_REQUESTED',
	'ACCEPTED',
	'NOT_REVIEWED'
];

/**
 * The verdicts a review may give. `NOT_REVIEWED` sends the paper back without feedback, for a
 * reason (`noReviewReasonSchema`, `docs/plans/paper-no-review.md`).
 */
export const reviewVerdictSchema = z.enum(['CHANGES_REQUESTED', 'ACCEPTED', 'NOT_REVIEWED'], {
	error: (issue) => m.reviewInvalidStatus({ status: String(issue.input) })
});
export type ReviewVerdict = z.output<typeof reviewVerdictSchema>;

/** Why a review gives no feedback. */
export const noReviewReasonSchema = z.enum(
	[
		'DUPLICATE',
		'WRONG_AGENDA_ITEM',
		'WRONG_PAPER_TYPE',
		'NOT_REVIEWABLE',
		'DIPLOMATIC_CODE',
		'OTHER'
	] satisfies NoReviewReason[],
	{ error: () => m.noReviewReasonInvalid() }
);

type NoReviewIssue =
	| 'REASON_REQUIRED'
	| 'REASON_WITHOUT_NO_REVIEW'
	| 'DUPLICATE_REQUIRED'
	| 'DUPLICATE_NOT_DUPLICATE'
	| 'COMMENT_REQUIRED';

/**
 * What is wrong with the reason a verdict comes with, if anything: a review without feedback
 * names its reason and a comment (`complete`; a draft may still lack them) and, for a duplicate,
 * the paper that counts instead; other verdicts name neither, and only a duplicate names a paper.
 */
function noReviewIssue({
	verdict,
	reason,
	duplicateOfPaperId,
	hasComment,
	complete
}: {
	verdict: string;
	reason: NoReviewReason | null | undefined;
	duplicateOfPaperId: string | null | undefined;
	hasComment: boolean;
	complete: boolean;
}): NoReviewIssue | undefined {
	if (duplicateOfPaperId != null && reason !== 'DUPLICATE') return 'DUPLICATE_NOT_DUPLICATE';
	if (verdict !== 'NOT_REVIEWED') return reason == null ? undefined : 'REASON_WITHOUT_NO_REVIEW';
	if (!complete) return undefined;
	if (reason == null) return 'REASON_REQUIRED';
	if (reason === 'DUPLICATE' && duplicateOfPaperId == null) return 'DUPLICATE_REQUIRED';
	return hasComment ? undefined : 'COMMENT_REQUIRED';
}

const NO_REVIEW_ISSUES: Record<NoReviewIssue, { path: string; message: () => string }> = {
	REASON_REQUIRED: { path: 'noReviewReason', message: () => m.noReviewReasonRequired() },
	REASON_WITHOUT_NO_REVIEW: {
		path: 'noReviewReason',
		message: () => m.noReviewReasonOnlyWithoutReview()
	},
	DUPLICATE_REQUIRED: { path: 'duplicateOfPaperId', message: () => m.noReviewDuplicateRequired() },
	DUPLICATE_NOT_DUPLICATE: {
		path: 'duplicateOfPaperId',
		message: () => m.noReviewDuplicateOnlyForDuplicate()
	},
	COMMENT_REQUIRED: { path: 'comments', message: () => m.noReviewCommentRequired() }
};

/**
 * The field-level check of a verdict's reason (`noReviewIssue`), for arguments naming the verdict
 * `verdictKey` and the review's text `commentKey` (a TipTap document, or Markdown over MCP).
 * Loose: the other arguments pass through.
 */
export function noReviewArgsSchema({
	verdictKey,
	commentKey,
	complete
}: {
	verdictKey: 'newStatus' | 'statusAfter';
	commentKey: 'comments' | 'content';
	complete: boolean;
}) {
	return z.looseObject({}).superRefine((args, ctx) => {
		const read = (key: string) => {
			const value = args[key];
			return typeof value === 'string' ? value : null;
		};
		const reason = noReviewReasonSchema.safeParse(read('noReviewReason'));
		const issue = noReviewIssue({
			verdict: read(verdictKey) ?? '',
			reason: reason.success ? reason.data : null,
			duplicateOfPaperId: read('duplicateOfPaperId'),
			hasComment: hasText(args[commentKey]),
			complete
		});
		if (!issue) return;
		const { path, message } = NO_REVIEW_ISSUES[issue];
		// the text's own argument: `comments`, or `content` over MCP
		ctx.addIssue({
			code: 'custom',
			path: [path === 'comments' ? commentKey : path],
			message: message()
		});
	});
}

/**
 * Whether a review's text, a TipTap document or Markdown, says anything the review shows: Markdown
 * as the draft stores it (a lone rule or empty markup converts to nothing), a document only with
 * its `doc` root.
 */
const hasText = (value: unknown) =>
	typeof value === 'string'
		? hasTextContent(markdownToReviewDocument(value))
		: isDocument(value) && hasTextContent(value);

/** Whether a value is a TipTap document the review display renders: anything else it drops. */
const isDocument = (value: unknown) =>
	typeof value === 'object' && value !== null && 'type' in value && value.type === 'doc';

/** The reason of a review without feedback, as stored: none for the other verdicts. */
export type NoReview = { reason: NoReviewReason; duplicateOfPaperId: string | null } | null;

/** The reason the checked arguments (`noReviewArgsSchema`) give: none without `noReviewReason`. */
export function noReviewOfArgs(args: {
	noReviewReason?: NoReviewReason | null;
	duplicateOfPaperId?: string | null;
}): NoReview {
	return args.noReviewReason
		? { reason: args.noReviewReason, duplicateOfPaperId: args.duplicateOfPaperId ?? null }
		: null;
}

/** The review's columns for its reason: both null for a review with feedback. */
export function noReviewColumns(noReview: NoReview) {
	return {
		noReviewReason: noReview?.reason ?? null,
		duplicateOfPaperId: noReview?.duplicateOfPaperId ?? null
	};
}

/**
 * The name a reviewer types to publish a review under (`anonymousAs: CUSTOM`). The argument's
 * validator runs when the argument is left out too, so it lets an absent name through;
 * whether one is needed is `reviewAnonymityArgsSchema`'s to say.
 */
export const reviewAnonymousNameSchema = z
	.string()
	.trim()
	.min(1, { error: () => m.reviewAnonymousNameRequired() })
	.max(80, { error: () => m.reviewAnonymousNameTooLong({ max: 80 }) })
	.nullish();

/** A typed name comes with `CUSTOM` and only with it. */
export const reviewAnonymityArgsSchema = z
	.looseObject({ anonymousAs: z.string().nullish(), anonymousName: z.string().nullish() })
	.refine((args) => (args.anonymousAs === 'CUSTOM') === (args.anonymousName != null), {
		error: () => m.reviewAnonymousNameRequired(),
		path: ['anonymousName']
	});

/** The paper with its latest version and the role whose flag it adds to. */
function fetchPaperForReview({ tx, paperId }: { tx: Transaction; paperId: string }) {
	return tx.query.paper
		.findFirst({
			where: { id: paperId },
			with: {
				versions: { orderBy: { version: 'desc' }, limit: 1, columns: { id: true } },
				delegation: {
					columns: { conferenceId: true },
					with: { assignedRole: { columns: { id: true, nationAlpha3Code: true } } }
				}
			}
		})
		.then(assertFindFirstExists);
}

/**
 * Refuses (CONFLICT) a draft or a paper without a version; returns the version to review, the
 * first of `versions`, which are loaded newest first. Review drafts check the same.
 */
export function assertReviewable<V>({
	paper
}: {
	paper: { status: PaperStatus; versions: readonly V[] };
}) {
	if (!REVIEWABLE_STATUSES.includes(paper.status)) {
		throw apiError({
			code: 'CONFLICT',
			message: m.reviewStatusNotReviewable({ status: translatePaperStatus(paper.status) })
		});
	}
	const latestVersion = paper.versions.at(0);
	if (!latestVersion) {
		throw apiError({ code: 'CONFLICT', message: m.reviewNoVersions() });
	}
	return latestVersion;
}

/**
 * Whether the note explaining notices about reviewed papers is to show now: once per reviewer, the
 * first time they review on a team whose role hears of them (`hearsOfReviewedPapers`). Writes down
 * that it showed (`reviewedPaperSetting.hintShownAt`) in the review's transaction.
 */
async function claimReviewedPapersHint({
	tx,
	reviewerId,
	conferenceId
}: {
	tx: Transaction;
	reviewerId: string;
	conferenceId: string;
}) {
	const member = await tx.query.teamMember.findFirst({
		where: { userId: reviewerId, conferenceId },
		columns: { role: true }
	});
	if (!member || !hearsOfReviewedPapers(member.role)) return false;
	const now = new Date();
	const claimed = await tx
		.insert(schema.reviewedPaperSetting)
		.values({ userId: reviewerId, hintShownAt: now })
		.onConflictDoUpdate({
			target: schema.reviewedPaperSetting.userId,
			set: { hintShownAt: now, updatedAt: now },
			setWhere: isNull(schema.reviewedPaperSetting.hintShownAt)
		})
		.returning({ userId: schema.reviewedPaperSetting.userId });
	return claimed.length > 0;
}

/**
 * Records a reviewer's verdict on a paper's latest version and gives the paper and the version
 * that status (`NOT_REVIEWED` with its reason, `noReview`); with `anonymousAs` the author reads that name (`anonymousName` for `CUSTOM`) instead of the reviewer's. The reviewer's review draft of the paper, if any, is deleted with it. Refuses (CONFLICT) a paper that is still a draft. Returns the review's id and the
 * flag piece the review uncovered (`flagPieces.ts`): the piece of the delegation's flag that is
 * found after the review and was not before, counted exactly as the flag collection counts it.
 * Whoever reviewed the paper before hears of the review (`announcePaperChange`, links to `origin`);
 * `showReviewedPapersHint` is true once per reviewer, with their first review on a team that hears
 * of changes on reviewed papers, for the note explaining that.
 */
export async function createPaperReview({
	paperId,
	comments,
	verdict,
	reviewerId,
	anonymousAs,
	anonymousName,
	noReview,
	origin
}: {
	paperId: string;
	comments: (typeof schema.paperReview.$inferInsert)['comments'];
	verdict: ReviewVerdict;
	/** The reason, exactly for `NOT_REVIEWED` (the arguments' check, `noReviewArgsSchema`). */
	noReview: NoReview;
	reviewerId: string;
	anonymousAs: (typeof schema.paperReview.$inferInsert)['anonymousAs'];
	anonymousName: (typeof schema.paperReview.$inferInsert)['anonymousName'];
	origin: string;
}) {
	const { versionId, draftDeleted, conferenceId, result } = await db.transaction(async (tx) => {
		const paper = await fetchPaperForReview({ tx, paperId });
		const latestVersion = assertReviewable({ paper });
		const flagRole = paper.delegation.assignedRole;
		const conferenceId = paper.delegation.conferenceId;
		const flagBefore = flagRole
			? await flagBeforeReview({ tx, conferenceId, role: flagRole })
			: null;

		const review = await tx
			.insert(schema.paperReview)
			.values({
				comments,
				paperVersionId: latestVersion.id,
				reviewerId,
				statusBefore: paper.status,
				statusAfter: verdict,
				anonymousAs,
				anonymousName,
				...noReviewColumns(noReview)
			})
			.returning({ id: schema.paperReview.id })
			.then(assertFirstEntryExists);

		await tx
			.update(schema.paper)
			.set({ status: verdict })
			.where(whereRows({ table: schema.paper, filter: { id: paperId } }));
		await tx
			.update(schema.paperVersion)
			.set({ status: verdict })
			.where(whereRows({ table: schema.paperVersion, filter: { id: latestVersion.id } }));

		// The reviewer's draft of this review is done with (`paperReviewDraft`).
		const deletedDrafts = await tx
			.delete(schema.paperReviewDraft)
			.where(whereRows({ table: schema.paperReviewDraft, filter: { paperId, reviewerId } }))
			.returning({ id: schema.paperReviewDraft.id });

		const flagAfter = flagRole ? await flagOfRole({ tx, conferenceId, role: flagRole }) : null;
		const unlockedPieceData = unlockedPieceOf({ before: flagBefore, after: flagAfter });
		const showReviewedPapersHint = await claimReviewedPapersHint({ tx, reviewerId, conferenceId });

		return {
			versionId: latestVersion.id,
			draftDeleted: deletedDrafts.length > 0,
			conferenceId,
			result: {
				reviewId: review.id,
				pieceUnlocked: unlockedPieceData !== null,
				unlockedPieceData,
				showReviewedPapersHint
			}
		};
	});
	announcePaperChange({ conferenceId, paperId, origin });
	paperReviewPubsub.created();
	if (draftDeleted) paperReviewDraftPubsub.removed();
	paperPubsub.updated(paperId);
	paperVersionPubsub.updated(versionId);
	// The verdict moves the paper into or out of lists filtered by status (the linked CHASE reads
	// accepted working papers only), which hear of it as rows coming and going, not as updates.
	paperPubsub.created();
	paperVersionPubsub.created();

	return result;
}

/**
 * The texts of these reviews with the names their reviewer greets or signs with masked
 * (`reviewNameMask.ts`): the reviewer's profile name and the name the review was published under.
 * `undefined` for a review whose text cannot be masked with confidence (its reviewer has no name
 * stored, or the text is no document): show none then. Reads the reviewer's name to mask it, which
 * never leaves this function; the caller has authorized reading the reviews.
 */
export async function maskedReviewComments(reviewIds: string[]) {
	const reviews = await db.query.paperReview.findMany({
		where: { id: { in: reviewIds } },
		columns: { id: true, comments: true, anonymousName: true },
		with: { reviewer: { columns: { givenName: true, familyName: true, preferredUsername: true } } }
	});
	return new Map(
		reviews.map((review) => {
			const reviewer = review.reviewer;
			const named = !!reviewer && /\p{L}/u.test(`${reviewer.givenName}${reviewer.familyName}`);
			const matcher = named
				? createNameMatcher({ people: [reviewer], pseudonyms: [review.anonymousName] })
				: undefined;
			return [review.id, maskReviewDocument({ value: review.comments, matcher })];
		})
	);
}
