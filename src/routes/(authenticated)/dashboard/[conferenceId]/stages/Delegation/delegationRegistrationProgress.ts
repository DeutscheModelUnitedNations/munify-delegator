import {
	applicationTextsComplete,
	MIN_DELEGATION_MEMBERS,
	MIN_ROLE_APPLICATIONS
} from '#lib/helpers/applicationReadiness';

/** What of a delegation's application the registration stage reads. */
export interface DelegationApplicationState {
	experience?: string | null;
	motivation?: string | null;
	members?: readonly unknown[] | null;
	appliedForRoles?: readonly unknown[] | null;
	applicationBlockers?: readonly unknown[] | null;
}

/**
 * Which steps of a delegation's application are done. The delegation is optional: the live
 * membership it comes from answers `null` for a moment when the member leaves or the delegation is
 * deleted, while the stage is still on screen (#817, #818), and a list can be missing from a result
 * of an older batch (#819). Missing counts as not done, never as a crash.
 */
export function delegationRegistrationProgress(
	delegation: DelegationApplicationState | null | undefined
) {
	const members = delegation?.members?.length ?? 0;
	const roles = delegation?.appliedForRoles?.length ?? 0;
	return {
		members,
		roles,
		membersComplete: members >= MIN_DELEGATION_MEMBERS,
		preferencesComplete: roles >= MIN_ROLE_APPLICATIONS.delegation,
		textsComplete: applicationTextsComplete(delegation ?? {}),
		blockersResolved: (delegation?.applicationBlockers?.length ?? 0) === 0
	};
}
