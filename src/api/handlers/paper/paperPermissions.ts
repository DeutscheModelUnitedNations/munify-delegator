import { db } from '#api/db/db';
import type * as schema from '#api/db/schema/index';
import { abilityBuilder, type ApiContext } from '#api/rumble';
import type { Context } from '#api/context';
import {
	assertTeamPermission,
	hasPartIn,
	hasTeamPermission,
	idIn,
	isInOwnDelegation,
	isParticipantIn,
	isSystemAdmin,
	isTeamMemberOfConference,
	ownParticipantIds,
	supervisedDelegationIds,
	linkedChase,
	PAPER_ROLES,
	RELEASED_MIRRORED_CONFERENCE,
	seatedConferenceIds,
	systemAdmin,
	type RuleArgs,
	type TeamRole,
	hop
} from '#api/services/authHelper/rules';
import { callerFacts, liveRule, liveWhere } from '#api/services/authHelper/callerFacts';
import { m } from '#lib/paraglide/messages';
import { assertFindFirstExists } from '@m1212e/rumble';
import { apiError } from '#api/services/errors';
import { writablePaperTypes, type PaperTypeSettings } from '#lib/helpers/paperTypes';
import { callerAsParticipant, callerUserId, actingUserId } from '#api/services/authHelper/utils';

type PaperType = (typeof schema.paper.$inferSelect)['type'];
type PaperStatus = (typeof schema.paper.$inferSelect)['status'];
type RoleKind = (typeof schema.conferenceRole.$inferSelect)['kind'];

/**
 * The abilities of papers. Their versions and reviews follow the paper
 * (`paperVersionPermissions.ts`, `paperReviewPermissions.ts`).
 */
export function registerPaperAbilities() {
	abilityBuilder.paper.allow(['read', 'update', 'delete']).when(systemAdmin);

	// The linked CHASE takes accepted working papers over as drafts (`docs/plans/chase-link.md`).
	abilityBuilder.paper.allow('read').when(
		linkedChase({
			where: {
				type: 'WORKING_PAPER' as const,
				delegation: { conference: RELEASED_MIRRORED_CONFERENCE },
				versions: { status: 'ACCEPTED' as const },
				// sent back without a review since: not taken over
				status: { ne: 'NOT_REVIEWED' as const }
			},
			columns: { id: true, delegationId: true, agendaItemId: true, type: true, status: true }
		})
	);

	// Authors read and update their own papers, and delete one while it is still a draft.
	abilityBuilder.paper.allow(['read', 'update']).when(liveWhere(authoredPaper));
	abilityBuilder.paper.allow('delete').when(
		liveWhere((args) => {
			const own = authoredPaper(args);
			return own && { ...own, status: 'DRAFT' as const };
		})
	);

	// The paper team (`reviewPapers`: reviewer, project management, participant care, team
	// coordinator, content lead) reads and updates the conference's papers, drafts included - the
	// reviewer edit mode. Only the text: the status is the author's (`assertCanUpdatePaper`), the
	// verdicts go through reviews. It also deletes any paper of its conference, drafts or not.
	abilityBuilder.paper
		.allow(['read', 'update', 'delete'])
		.when(liveWhere((args) => paperOfTeamConference({ ...args, roles: PAPER_ROLES })));

	// Supervisors read the submitted (non-draft) papers of the delegations they supervise.
	abilityBuilder.paper.allow('read').when(liveWhere(submittedPaperOfSupervisedDelegation));

	// Delegates read the submitted (non-draft) papers of their own delegation.
	abilityBuilder.paper.allow('read').when(liveWhere(submittedPaperOfOwnDelegation));

	// Everybody with a seat (`seatedConferenceIds`) reads every submitted paper of the conference,
	// the paper hub's "conference papers". A paper tells which delegation holds which role, hence
	// only once the assignment is released. Not who of the delegation wrote it, nor its status,
	// which is the reviewers' verdict (and a masked non-null column cannot be selected: the
	// conference view does not ask for it).
	abilityBuilder.paper.allow('read').when(
		liveRule((args) => {
			const where = submittedPaperOfSeatConference(args);
			return where && { where, columns: { status: false, authorParticipantId: false } };
		})
	);
}

/** Matches the caller's own papers; undefined for an anonymous caller. */
function authoredPaper(args: RuleArgs) {
	const ids = ownParticipantIds(args);
	return ids && { authorParticipantId: idIn(ids) };
}

/**
 * Matches the papers of the conferences where the caller holds one of `roles`. A paper has no
 * conference of its own: its delegation's.
 */
export function paperOfTeamConference(args: RuleArgs & { roles: readonly TeamRole[] }) {
	const delegation = isTeamMemberOfConference(args);
	return hop(delegation, (delegation) => ({ delegation }));
}

/** Matches the submitted (non-draft) papers of the delegations the caller supervises. */
export function submittedPaperOfSupervisedDelegation(args: RuleArgs) {
	const ids = supervisedDelegationIds(args);
	return ids && { delegationId: idIn(ids), status: { ne: 'DRAFT' as const } };
}

/** Matches the papers of the delegations the caller supervises (one of their members). */
export async function paperOfSupervisedDelegation(ctx: ApiContext) {
	const ids = supervisedDelegationIds({ ctx, facts: await callerFacts(ctx) });
	return { delegationId: idIn(ids ?? []) };
}

/** Matches the submitted (non-draft) papers of the caller's own delegations. */
export function submittedPaperOfOwnDelegation(args: RuleArgs) {
	const delegation = isInOwnDelegation(args);
	return delegation && { ...delegation, status: { ne: 'DRAFT' as const } };
}

/**
 * Matches the submitted (non-draft) papers of the conferences in which the caller has a seat
 * (`seatedConferenceIds`), but none sent back without a review (`NOT_REVIEWED`). A paper has no
 * conference of its own: its delegation's.
 */
export function submittedPaperOfSeatConference(args: RuleArgs) {
	const ids = seatedConferenceIds(args);
	return hop(ids && { conferenceId: idIn(ids) }, (delegation) => ({
		// a paper sent back without a review is its delegation's and the team's alone, until it is
		// handed in again
		status: { notIn: ['DRAFT' as const, 'NOT_REVIEWED' as const] },
		delegation
	}));
}

/**
 * Refuses (FORBIDDEN) unless the caller holds `reviewPapers` in the conference (reviewer, project
 * management, participant care, team coordinator, content lead).
 */
export function assertCanReviewPapers({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	return assertTeamPermission({ ctx, conferenceId, permission: 'reviewPapers' });
}

/** Whether the caller passes `assertCanReviewPapers`, without throwing. */
export function canReviewPapers({ ctx, conferenceId }: { ctx: ApiContext; conferenceId: string }) {
	return hasTeamPermission({ ctx, conferenceId, permission: 'reviewPapers' });
}

/**
 * `assertCanReviewPapers` for the conference the agenda item belongs to; NOT_FOUND for an unknown
 * agenda item.
 */
export async function assertCanReviewAgendaItemPapers({
	ctx,
	agendaItemId
}: {
	ctx: ApiContext;
	agendaItemId: string;
}) {
	const agendaItem = await db.query.committeeAgendaItem
		.findFirst({
			where: { id: agendaItemId },
			columns: {},
			with: { committee: { columns: { conferenceId: true } } }
		})
		.then(assertFindFirstExists);

	await assertCanReviewPapers({ ctx, conferenceId: agendaItem.committee.conferenceId });
}

/**
 * Refuses (FORBIDDEN) unless the caller may list the conference's papers: its paper team
 * (`reviewPapers`), its participants (delegate, single participant or supervisor) or a system
 * admin. Which papers each of them sees is the read ability's business.
 */
export async function assertCanReadConferencePapers({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	if (await canReviewPapers({ ctx, conferenceId })) return;
	await assertParticipantOfConference({ ctx, conferenceId });
}

/**
 * Refuses (FORBIDDEN) unless the caller takes part in the conference (delegate, single participant
 * or supervisor), or is a system admin.
 */
async function assertParticipantOfConference({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	ctx.mustBeLoggedIn();
	if (isSystemAdmin(ctx)) return;
	if (!(await isParticipantIn({ ctx, conferenceId }))) {
		throw apiError({ code: 'FORBIDDEN', message: m.accessDeniedParticipant() });
	}
}

/**
 * Why a delegation member may not write the paper, or undefined when they may. It goes by the
 * role their delegation holds once the assignment is released: a non-state actor sits in no
 * committee, so writes on any agenda item of the conference and may introduce itself across
 * committees (an introduction paper, without an agenda item); a nation writes on the agenda items
 * of the member's own committee only. Before the release the caller writes nothing: answering
 * differently per agenda item or paper type would tell them the committee and role their read
 * rules still mask. Which types the role may start at all is the conference's choice
 * (`writablePaperTypes`).
 */
export function paperWriteRefusal({
	member,
	paper,
	paperTypes
}: {
	member: {
		assignmentReleased: boolean;
		roleKind: RoleKind | null;
		assignedCommitteeId: string | null;
	};
	paper: {
		type: PaperType;
		/** The agenda item's committee, or null for a paper without one. */
		agendaItemCommitteeId: string | null;
	};
	/** The conference's switches for which papers each role kind may start. */
	paperTypes: PaperTypeSettings;
}) {
	const isNSA = member.roleKind === 'NON_STATE_ACTOR';
	if (!member.assignmentReleased || !(isNSA || member.roleKind === 'NATION')) {
		return apiError({ code: 'FORBIDDEN', message: m.paperNotYetAssigned() });
	}
	const refusal =
		paper.type === 'INTRODUCTION_PAPER'
			? introductionPaperRefusal({ isNSA, agendaItemCommitteeId: paper.agendaItemCommitteeId })
			: agendaItemPaperRefusal({
					isNSA,
					assignedCommitteeId: member.assignedCommitteeId,
					agendaItemCommitteeId: paper.agendaItemCommitteeId
				});
	if (refusal) return refusal;
	if (!writablePaperTypes({ settings: paperTypes, isNSA }).includes(paper.type)) {
		return apiError({ code: 'FORBIDDEN', message: m.paperTypeNotOffered() });
	}
	return undefined;
}

/** An introduction paper: non-state actors only, and never on an agenda item. */
function introductionPaperRefusal({
	isNSA,
	agendaItemCommitteeId
}: {
	isNSA: boolean;
	agendaItemCommitteeId: string | null;
}) {
	if (!isNSA)
		return apiError({ code: 'FORBIDDEN', message: m.paperIntroductionOnlyNonStateActors() });
	if (agendaItemCommitteeId) {
		return apiError({ code: 'INVALID_INPUT', message: m.paperIntroductionWithoutAgendaItem() });
	}
	return undefined;
}

/** Any other paper: on an agenda item, of the member's own committee unless a non-state actor. */
function agendaItemPaperRefusal({
	isNSA,
	assignedCommitteeId,
	agendaItemCommitteeId
}: {
	isNSA: boolean;
	assignedCommitteeId: string | null;
	agendaItemCommitteeId: string | null;
}) {
	if (!agendaItemCommitteeId)
		return apiError({ code: 'INVALID_INPUT', message: m.paperAgendaItemRequired() });
	if (!isNSA && agendaItemCommitteeId !== assignedCommitteeId) {
		return apiError({ code: 'FORBIDDEN', message: m.paperOnlyOwnCommittee() });
	}
	return undefined;
}

/**
 * Refuses unless the caller is a member of the delegation the paper is for (FORBIDDEN), the agenda
 * item is one of that delegation's conference (INVALID_INPUT; none for an introduction paper), and
 * the agenda item and paper type fit the delegation's role and the conference offers the type
 * (`paperWriteRefusal`). The author is
 * always the caller and the conference the delegation's, so neither is an argument. Only checked
 * here, not in the database: a member moved to another committee later keeps the papers they
 * wrote. Returns the caller's participant row, which the paper is written under, and the
 * conference.
 */
export async function assertCanCreatePaper({
	ctx,
	args
}: {
	ctx: ApiContext;
	args: { delegationId: string; agendaItemId?: string | null; type: PaperType };
}) {
	const caller = callerAsParticipant(ctx);
	const membership = await db.query.delegationMember.findFirst({
		where: { delegationId: args.delegationId, participant: { userId: caller } },
		columns: { conferenceParticipantId: true, assignedCommitteeId: true },
		with: {
			delegation: {
				columns: {},
				with: {
					assignedRole: { columns: { kind: true } },
					conference: {
						columns: {
							id: true,
							assignmentReleased: true,
							nsaIntroductionPapers: true,
							nsaPositionPapers: true,
							nsaWorkingPapers: true,
							nationPositionPapers: true,
							nationWorkingPapers: true
						}
					}
				}
			}
		}
	});
	if (!membership) {
		throw apiError({ code: 'FORBIDDEN', message: m.paperOnlyOwnDelegation() });
	}
	const conference = membership.delegation.conference;
	const agendaItemCommitteeId = args.agendaItemId
		? await agendaItemCommitteeIn({ agendaItemId: args.agendaItemId, conferenceId: conference.id })
		: null;
	const refusal = paperWriteRefusal({
		member: {
			assignmentReleased: conference.assignmentReleased,
			roleKind: membership.delegation.assignedRole?.kind ?? null,
			assignedCommitteeId: membership.assignedCommitteeId
		},
		paper: { type: args.type, agendaItemCommitteeId },
		paperTypes: conference
	});
	if (refusal) throw refusal;
	return { authorParticipantId: membership.conferenceParticipantId, conferenceId: conference.id };
}

/** The committee of the agenda item; refuses (INVALID_INPUT) one of another conference. */
async function agendaItemCommitteeIn({
	agendaItemId,
	conferenceId
}: {
	agendaItemId: string;
	conferenceId: string;
}) {
	const agendaItem = await db.query.committeeAgendaItem.findFirst({
		where: { id: agendaItemId, committee: { conferenceId } },
		columns: { committeeId: true }
	});
	if (!agendaItem) {
		throw apiError({ code: 'INVALID_INPUT', message: m.paperAgendaItemOtherConference() });
	}
	return agendaItem.committeeId;
}

/**
 * Refuses (NOT_FOUND) unless the caller may update the paper (the row's update ability: its
 * author, the paper team, a system admin). Only the author sets the status (FORBIDDEN otherwise):
 * the team edits the text and keeps the status, its verdicts go through reviews.
 *
 * Returns the caller's id when they edit someone else's paper (a reviewer's edit), else undefined.
 */
export async function assertCanUpdatePaper({
	ctx,
	paperId,
	status
}: {
	ctx: ApiContext;
	paperId: string;
	status: PaperStatus | null | undefined;
}) {
	const paper = await db.query.paper
		.findFirst({
			...(await ctx.abilities.paper.filter('update')).merge({ where: { id: paperId } }).query
				.single,
			columns: { id: true },
			with: { authorParticipant: { columns: { userId: true } } }
		})
		.then(assertFindFirstExists);
	const isAuthor = paper.authorParticipant.userId === callerUserId(ctx);
	if (status != null && !isAuthor) {
		throw apiError({ code: 'FORBIDDEN', message: m.paperStatusOnlyThroughReview() });
	}
	return isAuthor ? undefined : actingUserId(ctx);
}

/**
 * Whether the caller may have a paper set in the conference's branding (`/api/pdf`): its title and
 * logo go to the people with a part in it, as participants or on its team, as the papers do.
 */
export async function mayPrintPaperOf({
	ctx,
	conferenceId
}: {
	ctx: Context;
	conferenceId: string;
}) {
	const partIn = hasPartIn({ ctx, facts: await callerFacts(ctx) });
	if (!partIn) return false;
	const conference = await db.query.conference.findFirst({
		where: { AND: [{ id: conferenceId }, partIn] },
		columns: { id: true }
	});
	return !!conference;
}
