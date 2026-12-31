import { LIST_LIMITS } from '#lib/api/listLimits';
import { client } from '#lib/api/rumbleClient/client';
import { submittedPapersOf } from './tabs/papers';

/**
 * The filters for one person's rows in one conference: `forUser` for tables naming them directly
 * (team members), `registrationOfUser` for registrations, which reach the conference and the user
 * through their participant row.
 */
function userInConference({ userId, conferenceId }: { userId: string; conferenceId: string }) {
	return {
		forUser: { where: { conferenceId: { eq: conferenceId }, userId: { eq: userId } } },
		registrationOfUser: {
			where: { conference: { id: { eq: conferenceId } }, user: { id: { eq: userId } } }
		}
	};
}

/**
 * Who someone is in one conference: their name (no row when there is no such person), which registrations they hold there, their
 * participant row and waiting list entry, whether they wrote a paper, and the conference's state.
 *
 * This is what the user card's header renders and what decides which tabs it offers. Every tab
 * fetches the rest of what it shows on its own, once it is opened.
 */
export async function fetchUserCardRoles({
	userId,
	conferenceId
}: {
	userId: string;
	conferenceId: string;
}) {
	const { forUser, registrationOfUser } = userInConference({ userId, conferenceId });

	const [
		users,
		delegationMembers,
		singleParticipants,
		conferenceSupervisors,
		teamMembers,
		participants,
		waitingListEntries,
		papers,
		conference
	] = await Promise.all([
		// a list, so an id nobody has (or the caller may not see) yields nothing rather than an error
		client.subscribe.users({
			__args: { where: { id: { eq: userId } }, limit: 1 },
			id: true,
			givenName: true,
			familyName: true,
			pronouns: true
		}),
		client.subscribe.delegationMembers({
			__args: registrationOfUser,
			id: true,
			isHeadDelegate: true,
			assignedCommittee: { id: true, abbreviation: true },
			delegation: {
				id: true,
				applied: true,
				assignedRole: {
					id: true,
					kind: true,
					name: true,
					icon: true,
					nation: { alpha2Code: true, alpha3Code: true }
				}
			}
		}),
		client.subscribe.singleParticipants({
			__args: registrationOfUser,
			id: true,
			applied: true,
			assignedRole: { id: true, name: true, icon: true }
		}),
		client.subscribe.conferenceSupervisors({
			__args: { ...registrationOfUser, limit: LIST_LIMITS.own },
			id: true,
			supervisedDelegationMembers: {
				id: true,
				delegation: { id: true, assignedRole: { id: true } }
			},
			supervisedSingleParticipants: { id: true, assignedRole: { id: true } }
		}),
		client.subscribe.teamMembers({ __args: forUser, id: true, role: true }),
		client.subscribe.conferenceParticipants({ __args: forUser, id: true }),
		client.subscribe.waitingListEntries({ __args: forUser, id: true, assignedAt: true }),
		client.subscribe.papers({
			__args: { where: submittedPapersOf({ userId, conferenceId }), limit: 1 },
			id: true
		}),
		client.subscribe.conference({ __args: { id: conferenceId }, id: true, state: true })
	]);

	// Handed back as the live results themselves: they only stay live while they are read inside
	// the caller's reactive context, so picking the one row out of each happens there.
	return {
		users,
		delegationMembers,
		singleParticipants,
		conferenceSupervisors,
		teamMembers,
		participants,
		waitingListEntries,
		papers,
		conference
	};
}

type Roles = Awaited<ReturnType<typeof fetchUserCardRoles>>;

/** The single registration of each kind a person can hold in one conference. */
export type UserCardRoles = {
	delegationMember: Roles['delegationMembers'][number] | undefined;
	singleParticipant: Roles['singleParticipants'][number] | undefined;
	conferenceSupervisor: Roles['conferenceSupervisors'][number] | undefined;
	teamMember: Roles['teamMembers'][number] | undefined;
};

/** A registration as far as access is concerned: whether it holds a role. */
interface MaybeAssigned {
	assignedRole?: object | null;
}

/** What `hasConferenceAccess` reads of the registrations in `UserCardRoles`. */
interface AccessRoles {
	delegationMember?: { delegation: MaybeAssigned } | null;
	singleParticipant?: MaybeAssigned | null;
	conferenceSupervisor?: {
		supervisedDelegationMembers: readonly { delegation: MaybeAssigned }[];
		supervisedSingleParticipants: readonly MaybeAssigned[];
	} | null;
	teamMember?: object | null;
}

/**
 * Whether the person has a confirmed place at the conference: a team member, an assigned
 * delegation member or single participant, or a supervisor of at least one of those.
 */
export function hasConferenceAccess({
	delegationMember,
	singleParticipant,
	conferenceSupervisor,
	teamMember
}: AccessRoles) {
	if (teamMember) return true;
	if (delegationMember?.delegation.assignedRole) return true;
	if (singleParticipant?.assignedRole) return true;
	return !!conferenceSupervisor && supervisesAnyAssigned(conferenceSupervisor);
}

/** How far somebody without a seat has come towards one. */
export type ParticipationStage = 'waitingList' | 'registered' | 'applied' | 'notSeated';

/** States in which the assignment has happened, so an application without a role has none. */
const AFTER_ASSIGNMENT = new Set(['PREPARATION', 'ACTIVE', 'POST']);

/** Whether the conference has not handed out its seats yet, so what counts is the application. */
export const isApplicationTime = (conferenceState: string) =>
	!AFTER_ASSIGNMENT.has(conferenceState);

/**
 * The stage the header shows for someone applying for a seat. Undefined once they have one, for the
 * team, supervisors and anybody else without an application or a waiting list entry.
 */
export function participationStage({
	application,
	waitingListEntry,
	conferenceState
}: {
	/** The delegation's or the single participant's application */
	application?: { applied: boolean; assignedRole?: object | null } | null;
	waitingListEntry?: { assignedAt: Date | null } | null;
	conferenceState: string;
}): ParticipationStage | undefined {
	if (application?.assignedRole) return undefined;
	// An applicant who got no seat keeps their application while they wait for one
	if (waitingListEntry && !waitingListEntry.assignedAt) return 'waitingList';
	if (application?.applied) return AFTER_ASSIGNMENT.has(conferenceState) ? 'notSeated' : 'applied';
	if (application) return 'registered';
	return undefined;
}

function supervisesAnyAssigned(supervisor: NonNullable<AccessRoles['conferenceSupervisor']>) {
	return (
		supervisor.supervisedDelegationMembers.some((dm) => dm.delegation.assignedRole) ||
		supervisor.supervisedSingleParticipants.some((sp) => sp.assignedRole)
	);
}
