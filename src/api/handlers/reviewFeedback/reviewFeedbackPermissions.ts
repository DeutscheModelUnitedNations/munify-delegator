import { abilityBuilder, type ApiContext } from '#api/rumble';
import { assertTeamPermission, systemAdmin } from '#api/services/authHelper/rules';
import { callerUserId } from '#api/services/authHelper/utils';
import { callerFacts } from '#api/services/authHelper/callerFacts';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';
import { db } from '#api/db/db';

/**
 * Who rates reviews and who reads the ratings (`docs/architecture/review-feedback.md`). The rating
 * rows have no object type: nobody reads them but through `reviewFeedbackStatistics`.
 */
export function registerReviewFeedbackAbilities() {
	abilityBuilder.reviewFeedback.allow(['read', 'update', 'delete']).when(systemAdmin);
	abilityBuilder.reviewFeedbackReceipt.allow(['read', 'update', 'delete']).when(systemAdmin);
}

/**
 * The caller rating in person: their own account, signed in themselves. Undefined while
 * impersonating (somebody of the team would rate in the author's name) and for an AI assistant.
 */
export function inPersonRater(ctx: { oidc: { impersonator?: unknown }; mcp?: unknown }): boolean {
	return !ctx.oidc.impersonator && !ctx.mcp;
}

/** The reviews among `reviewIds` on the caller's own papers: only their author is asked. */
export async function ownReviewIds({
	ctx,
	reviewIds
}: {
	ctx: ApiContext;
	reviewIds: readonly string[];
}) {
	if (!callerUserId(ctx) || reviewIds.length === 0) return new Set<string>();
	const versionIds = (await callerFacts(ctx)).authoredPapers.flatMap((paper) => paper.versionIds);
	if (versionIds.length === 0) return new Set<string>();
	const rows = await db.query.paperReview.findMany({
		where: { id: { in: [...reviewIds] }, paperVersionId: { in: versionIds } },
		columns: { id: true }
	});
	return new Set(rows.map((row) => row.id));
}

/**
 * Refuses unless the caller wrote the paper the review is on (NOT_FOUND) and rates in person
 * (FORBIDDEN: not while impersonating, not as an AI assistant).
 */
export async function assertCanRateReview({
	ctx,
	reviewId
}: {
	ctx: ApiContext;
	reviewId: string;
}) {
	ctx.mustBeLoggedIn();
	if (!inPersonRater(ctx)) {
		throw apiError({ code: 'FORBIDDEN', message: m.reviewFeedbackOnlyInPerson() });
	}
	const own = await ownReviewIds({ ctx, reviewIds: [reviewId] });
	if (!own.has(reviewId)) {
		throw apiError({ code: 'NOT_FOUND', message: m.reviewFeedbackNotFound() });
	}
}

/**
 * Refuses (FORBIDDEN) unless the caller holds `readReviewFeedback` in the conference: project
 * management and content leads (and system admins).
 */
export async function assertCanReadReviewFeedback({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	await assertTeamPermission({ ctx, conferenceId, permission: 'readReviewFeedback' });
}
