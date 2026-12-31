import { abilities } from '#api/rumble';
import { sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db, schema } from '#api/db/db';
import {
	PAPER_ROLES,
	idIn,
	linkedChase,
	matchesNothing,
	NOTHING,
	RELEASED_MIRRORED_CONFERENCE,
	systemAdmin,
	hop
} from '#api/services/authHelper/rules';
import { callerUserId } from '#api/services/authHelper/utils';
import { liveRule, liveWhere } from '#api/services/authHelper/callerFacts';
import {
	paperOfTeamConference,
	submittedPaperOfOwnDelegation,
	submittedPaperOfSeatConference,
	submittedPaperOfSupervisedDelegation
} from '../paper/paperPermissions';

/**
 * The abilities of paper versions, which follow what the reader may read of the paper. Versions
 * are written by `createPaper` / `updatePaper` and `createPaperReview`, never through an ability.
 */
export function registerPaperVersionAbilities() {
	abilities.paperVersion.allow(['read', 'update', 'delete']).when(systemAdmin);

	// The accepted versions of working papers, for the linked CHASE's drafts.
	abilities.paperVersion.allow('read').when(
		linkedChase({
			where: {
				status: 'ACCEPTED' as const,
				paper: {
					type: 'WORKING_PAPER' as const,
					// sent back without a review since: not taken over
					status: { ne: 'NOT_REVIEWED' as const },
					delegation: { conference: RELEASED_MIRRORED_CONFERENCE }
				}
			},
			columns: { id: true, paperId: true, version: true, content: true, status: true }
		})
	);

	// Authors read every version of their own papers, drafts included. Outside the paper team
	// nobody reads who of the team edited a version (`editedByTeam` tells that one did): reviews
	// may be anonymous, and the editor's id would give the reviewer away.
	abilities.paperVersion
		.allow('read')
		.when(
			liveRule(({ ctx, facts }) =>
				withoutEditor(
					callerUserId(ctx)
						? { paperId: idIn(facts.authoredPapers.map((paper) => paper.id)) }
						: undefined
				)
			)
		);

	// The paper team (`reviewPapers`: reviewer, project management, participant care, team
	// coordinator, content lead) reads every version of the conference's papers.
	abilities.paperVersion.allow('read').when(
		liveWhere((args) => {
			const paper = paperOfTeamConference({ ...args, roles: PAPER_ROLES });
			return hop(paper, (paper) => ({ paper }));
		})
	);

	// Supervisors of the delegation, and its delegates (the second rule), read the submitted
	// versions of its submitted papers, never a draft - what they may read of the paper itself.
	abilities.paperVersion.allow('read').when(
		liveRule((args) => {
			const paper = submittedPaperOfSupervisedDelegation(args);
			return withoutEditor(hop(paper, (paper) => ({ status: { ne: 'DRAFT' as const }, paper })));
		})
	);
	abilities.paperVersion.allow('read').when(
		liveRule((args) => {
			const paper = submittedPaperOfOwnDelegation(args);
			return withoutEditor(hop(paper, (paper) => ({ status: { ne: 'DRAFT' as const }, paper })));
		})
	);

	// Everybody with a seat in the conference reads its submitted papers as they stand: the latest
	// submitted version only, without its status (the reviewers' verdict). Earlier versions stay
	// with the author, the delegation, its supervisors and the paper team.
	abilities.paperVersion.allow('read').when(
		liveRule(async (args) => {
			const paper = submittedPaperOfSeatConference(args);
			if (!paper) return undefined;
			const where = matchesNothing(paper) ? NOTHING : await latestSubmittedVersions(paper);
			return { where, columns: { status: false, editedByUserId: false } };
		})
	);
}

/** Grants `where` without the team member who edited a version. */
function withoutEditor<W extends object>(where: W | undefined) {
	return where && { where, columns: { editedByUserId: false } };
}

/**
 * The latest submitted version of each paper `paper` matches. Looked up first: a rule cannot
 * compare a row with the others of its table.
 */
async function latestSubmittedVersions(
	paper: NonNullable<ReturnType<typeof submittedPaperOfSeatConference>>
) {
	const versions = await db.query.paperVersion.findMany({
		where: { status: { ne: 'DRAFT' }, paper, RAW: isLatestSubmittedVersion },
		columns: { id: true }
	});
	return { id: idIn(versions.map((version) => version.id)) };
}

const laterVersion = alias(schema.paperVersion, 'later_version');

/** Matches a version no later submitted (non-draft) version of the same paper follows. */
export function isLatestSubmittedVersion(version: typeof schema.paperVersion) {
	return sql`not exists (select 1 from ${schema.paperVersion} as ${laterVersion} where ${laterVersion.paperId} = ${version.paperId} and ${laterVersion.status} <> 'DRAFT' and ${laterVersion.version} > ${version.version})`;
}
