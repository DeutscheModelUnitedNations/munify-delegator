import { db } from '#api/db/db';
import { abilityBuilder, type ApiContext } from '#api/rumble';
import {
	idIn,
	PAPER_ROLES,
	systemAdmin,
	teamConference,
	hop
} from '#api/services/authHelper/rules';
import { callerUserId } from '#api/services/authHelper/utils';
import { liveRule, liveWhere, type CallerFacts } from '#api/services/authHelper/callerFacts';
import {
	paperOfTeamConference,
	submittedPaperOfSupervisedDelegation
} from '../paper/paperPermissions';
import { m } from '#lib/paraglide/messages';
import { apiError } from '#api/services/errors';

/** The abilities of paper reviews: written through `createPaperReview`, never updated. */
export function registerPaperReviewAbilities() {
	abilityBuilder.paperReview.allow(['read', 'update', 'delete']).when(systemAdmin);

	// Authors read the reviews of their own papers, but not who wrote one published under a team
	// name (`anonymousAs`): the `reviewer` relation then resolves to nothing.
	const ownPaperVersions = (facts: CallerFacts) =>
		idIn(facts.authoredPapers.flatMap((paper) => paper.versionIds));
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

	// Supervisors read why a paper of the delegations they supervise came back without a review
	// (`NOT_REVIEWED`: reason, duplicate, comment), never who gave it. Other reviews stay between
	// authors and the team.
	abilityBuilder.paperReview.allow('read').when(
		liveRule((args) => {
			const paper = submittedPaperOfSupervisedDelegation(args);
			const where = hop(paper, (paper) => ({
				statusAfter: 'NOT_REVIEWED' as const,
				paperVersion: { paper }
			}));
			return where && { where, columns: { reviewerId: false } };
		})
	);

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
	return { reviewerId: ctx.mustBeLoggedIn().sub };
}
