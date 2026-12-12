import { type Transaction, db, schema } from '#api/db/db';
import { assertFindFirstExists, assertFirstEntryExists } from '@m1212e/rumble';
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
import { announcePaperChange } from '#api/handlers/paper/paperSubmissionNotice';

type PaperStatus = (typeof schema.paper.$inferSelect)['status'];

/** A paper can be reviewed once it is out: drafts are the author's alone. */
const REVIEWABLE_STATUSES: readonly PaperStatus[] = [
	'SUBMITTED',
	'REVISED',
	'CHANGES_REQUESTED',
	'ACCEPTED'
];

/** The verdicts a review may give. */
export const reviewVerdictSchema = z.enum(['CHANGES_REQUESTED', 'ACCEPTED'], {
	error: (issue) => m.reviewInvalidStatus({ status: String(issue.input) })
});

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
 * that status; with `anonymousAs` the author reads that name (`anonymousName` for `CUSTOM`) instead of the reviewer's. The reviewer's review draft of the paper, if any, is deleted with it. Refuses (CONFLICT) a paper that is still a draft. Returns the review's id and the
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
	origin
}: {
	paperId: string;
	comments: (typeof schema.paperReview.$inferInsert)['comments'];
	verdict: z.output<typeof reviewVerdictSchema>;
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
				anonymousName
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
