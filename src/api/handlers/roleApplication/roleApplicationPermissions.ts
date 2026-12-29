import { allowed } from '#api/services/authHelper/utils';
import { abilities, type ApiContext } from '#api/rumble';
import { db } from '#api/db/db';
import {
	hop,
	idIn,
	isInOwnDelegation,
	isTeamMemberOfConference,
	ledDelegationIds,
	PARTICIPANT_CARE_ROLES,
	supervisedDelegationIds,
	systemAdmin
} from '#api/services/authHelper/rules';
import { liveWhere } from '#api/services/authHelper/callerFacts';
import { assertFindFirstExists } from '#api/services/rows';
import { m } from '#lib/paraglide/messages';
import { apiError } from '#api/services/errors';

export function registerRoleApplicationAbilities() {
	abilities.roleApplication.allow(['read', 'update', 'delete']).when(systemAdmin);

	// Every delegate reads their own delegation's role applications.
	abilities.roleApplication.allow('read').when(liveWhere(isInOwnDelegation));

	// The head delegate may update and delete their delegation's role applications until it has
	// applied - the same line the delegation's own update ability draws.
	abilities.roleApplication.allow(['update', 'delete']).when(
		liveWhere((args) => {
			const led = ledDelegationIds(args, { notApplied: true });
			return led && { delegationId: idIn(led) };
		})
	);

	// Participant care (project management and participant care) reads, updates and deletes the role
	// applications of its conference, also after the delegation applied, as it may the delegation.
	abilities.roleApplication.allow(['read', 'update', 'delete']).when(
		liveWhere((args) => {
			const delegation = isTeamMemberOfConference({ ...args, roles: PARTICIPANT_CARE_ROLES });
			return hop(delegation, (delegation) => ({ delegation }));
		})
	);

	// Supervisors read those of the delegations they supervise.
	abilities.roleApplication.allow('read').when(
		liveWhere((args) => {
			const ids = supervisedDelegationIds(args);
			return ids && { delegationId: idIn(ids) };
		})
	);
}

/**
 * Refuses (NOT_FOUND) unless the caller's update ability reaches the delegation - its head delegate
 * until it has applied, or `manageParticipants` (project management and participant care) in its
 * conference. The role being a nation or non-state actor of its conference is the database's check
 * (`role_application_same_conference`, `role_application_role_kind`).
 */
export async function assertCanCreateRoleApplication({
	ctx,
	args
}: {
	ctx: ApiContext;
	args: { delegationId: string; roleId: string };
}) {
	await db.query.delegation
		.findFirst({
			where: await allowed({
				ctx,
				table: 'delegation',
				action: 'update',
				where: { id: args.delegationId }
			}),
			columns: { id: true }
		})
		.then(assertFindFirstExists);
}

/**
 * Refuses (NOT_FOUND) unless the caller's delete ability reaches the role application: the head
 * delegate until the delegation has applied, or `manageParticipants` (project management and
 * participant care) in its conference. Returns its id and delegation, whose ranks close the gap
 * afterwards.
 */
export async function assertCanDeleteRoleApplication({ ctx, id }: { ctx: ApiContext; id: string }) {
	const deletable = await db.query.roleApplication.findFirst({
		where: await allowed({ ctx, table: 'roleApplication', action: 'delete', where: { id } }),
		columns: { id: true, delegationId: true }
	});
	if (!deletable) {
		throw apiError({ code: 'NOT_FOUND', message: m.deleteNotFoundOrForbidden() });
	}
	return deletable;
}

/**
 * Refuses (NOT_FOUND) unless the caller's update ability reaches both role applications (as for
 * deleting one), and (INVALID_INPUT) unless they belong to one delegation. Returns them.
 */
export async function assertCanSwapRoleApplicationRanks({
	ctx,
	firstId,
	secondId
}: {
	ctx: ApiContext;
	firstId: string;
	secondId: string;
}) {
	const updatable = async (id: string) => ({
		where: await allowed({ ctx, table: 'roleApplication', action: 'update', where: { id } })
	});
	const [first, second] = await Promise.all([
		db.query.roleApplication.findFirst(await updatable(firstId)).then(assertFindFirstExists),
		db.query.roleApplication.findFirst(await updatable(secondId)).then(assertFindFirstExists)
	]);
	if (first.delegationId !== second.delegationId) {
		throw apiError({ code: 'INVALID_INPUT', message: m.roleApplicationsOfDifferentDelegations() });
	}
	return { first, second };
}
