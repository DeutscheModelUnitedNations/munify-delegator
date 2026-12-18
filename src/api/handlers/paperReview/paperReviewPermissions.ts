import { db } from '#api/db/db';
import { abilityBuilder, type ApiContext } from '#api/rumble';
import {
	idIn,
	isSystemAdmin,
	PAPER_ROLES,
	systemAdmin,
	teamConference,
	hop,
	type RuleArgs
} from '#api/services/authHelper/rules';
import { callerUserId, actingUserId } from '#api/services/authHelper/utils';
import {
	callerFacts,
	liveRule,
	liveWhere,
	type CallerFacts
} from '#api/services/authHelper/callerFacts';
import {
	paperOfTeamConference,
	submittedPaperOfOwnDelegation,
	submittedPaperOfSupervisedDelegation
} from '../paper/paperPermissions';
import { m } from '#lib/paraglide/messages';
import { apiError } from '#api/services/errors';

/**
 * What the delegation and its supervisors do not read of a `NOT_REVIEWED` review: the reviewer,
 * the name it was published under and the comment. `comments` is non-null: only its authors and
 * the team may select it.
 */
const NO_REVIEW_HIDDEN_COLUMNS = {
	reviewerId: false,
	anonymousAs: false,
	anonymousName: false,
	comments: false
} as const;

/** The versions of the papers the caller wrote. */
const ownPaperVersions = (facts: CallerFacts) =>
	idIn(facts.authoredPapers.flatMap((paper) => paper.versionIds));

/**
 * The reviews among `reviewIds` whose text the caller may read: those of their own papers and,
 * for the paper team, those of the conference's papers. The delegation and supervisors of a paper
 * sent back without a review read only that and why (`NO_REVIEW_HIDDEN_COLUMNS`), so derived
 * texts (`maskedComments`) must not reach them either.
 */
export async function reviewIdsWithReadableText({
	ctx,
	reviewIds
}: {
	ctx: ApiContext;
	reviewIds: readonly string[];
}) {
	if (isSystemAdmin(ctx)) return new Set(reviewIds);
	const readable = textReadableReviews({ ctx, facts: await callerFacts(ctx) });
	if (readable.length === 0 || reviewIds.length === 0) return new Set<string>();
	const rows = await db.query.paperReview.findMany({
		where: { id: { in: [...reviewIds] }, OR: readable },
		columns: { id: true }
	});
	return new Set(rows.map((row) => row.id));
}

/** The reviews whose text the caller reads: of their own papers, and the paper team's. */
function textReadableReviews(args: RuleArgs) {
	const team = hop(paperOfTeamConference({ ...args, roles: PAPER_ROLES }), (paper) => ({
		paperVersion: { paper }
	}));
	const own = callerUserId(args.ctx) ? { paperVersionId: ownPaperVersions(args.facts) } : undefined;
	return [own, team].filter((where) => where !== undefined);
}

/** The abilities of paper reviews: written through `createPaperReview`, never updated. */
export function registerPaperReviewAbilities() {
	abilityBuilder.paperReview.allow(['read', 'update', 'delete']).when(systemAdmin);

	// Authors read the reviews of their own papers, but not who wrote one published under a team
	// name (`anonymousAs`): the `reviewer` relation then resolves to nothing.
	abilityBuilder.paperReview
		.allow('read')
		.when(
			liveWhere(({ ctx, facts }) =>
				callerUserId(ctx)
					? { paperVersionId: ownPaperVersions(facts), anonymousAs: { isNull: true } as const }
					: undefined
			)
		);
	abilityBuilder.paperReview.allow('read').when(
		liveRule(({ ctx, facts }) =>
			callerUserId(ctx)
				? {
						where: {
							paperVersionId: ownPaperVersions(facts),
							anonymousAs: { isNotNull: true } as const
						},
						columns: { reviewerId: false }
					}
				: undefined
		)
	);

	// That a paper came back without a review (`NOT_REVIEWED`) and why (reason, duplicate) reaches
	// the whole delegation and its supervisors; who reviewed it and the comment stay between the
	// authors and the team, as with every other review.
	for (const paperRule of [submittedPaperOfOwnDelegation, submittedPaperOfSupervisedDelegation]) {
		abilityBuilder.paperReview.allow('read').when(
			liveRule((args) => {
				const where = hop(paperRule(args), (paper) => ({
					statusAfter: 'NOT_REVIEWED' as const,
					paperVersion: { paper }
				}));
				return where && { where, columns: NO_REVIEW_HIDDEN_COLUMNS };
			})
		);
	}

	// The paper team (`reviewPapers`: reviewer, project management, participant care, team
	// coordinator, content lead) reads the reviews of the conference's papers.
	abilityBuilder.paperReview.allow('read').when(
		liveWhere((args) => {
			const paper = paperOfTeamConference({ ...args, roles: PAPER_ROLES });
			return hop(paper, (paper) => ({ paperVersion: { paper } }));
		})
	);
}

/**
 * Refuses (NOT_FOUND) unless the paper exists in a conference where the caller holds
 * `reviewPapers` (reviewer, project management, participant care, team coordinator, content lead).
 * Reading the paper is not enough to review it. Returns the caller's id, the review's reviewer.
 */
export async function assertCanReviewPaper({ ctx, paperId }: { ctx: ApiContext; paperId: string }) {
	const paper = await db.query.paper.findFirst({
		where: {
			id: paperId,
			delegation: { conference: await teamConference({ ctx, permission: 'reviewPapers' }) }
		},
		columns: { id: true }
	});
	if (!paper) throw apiError({ code: 'NOT_FOUND', message: m.reviewOnlyReviewers() });
	return { reviewerId: actingUserId(ctx) };
}
