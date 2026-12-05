import { m } from '#lib/paraglide/messages';
import { db, schema } from '#api/db/db';
import { abilityBuilder, type ApiContext } from '#api/rumble';
import {
	assertTeamPermission,
	hasTeamPermission,
	isSystemAdmin,
	isTeamMemberOfConference,
	participatesIn,
	systemAdmin
} from '#api/services/authHelper/rules';
import { liveWhere } from '#api/services/authHelper/callerFacts';
import { lookedAfterBy } from '#api/handlers/user/userPermissions';
import { rolesWithTeamPermission } from '#lib/helpers/teamRoles';
import { apiError } from '#api/services/errors';

/**
 * Who may manage somebody's login at the identity provider: holders of `manageAccounts`
 * (participant care and project management) in a conference the person takes part in, by the
 * rule of impersonation (`lookedAfterBy`), since a change to the login reaches every conference
 * of the person; never an AI assistant, never while impersonating. The log of those changes is
 * read by the same people in the conference it was made in.
 */

const MANAGE_ACCOUNT_ROLES =
	rolesWithTeamPermission('manageAccounts') ?? schema.teamRole.enumValues;

export function registerAccountActionAbilities() {
	abilityBuilder.accountAction.allow(['read', 'update', 'delete']).when(systemAdmin);
	abilityBuilder.accountAction
		.allow('read')
		.when(liveWhere((args) => isTeamMemberOfConference({ ...args, roles: MANAGE_ACCOUNT_ROLES })));
}

/**
 * The caller, if they act in person: signed in, neither as somebody else (impersonation) nor
 * through an AI assistant. Logins are managed only so.
 */
export function inPersonCaller<U>(ctx: {
	oidc: { user?: U; impersonator?: unknown };
	mcp?: unknown;
}): U | undefined {
	return ctx.oidc.impersonator || ctx.mcp ? undefined : ctx.oidc.user;
}

/**
 * The person's row if the caller may manage their login from `conferenceId`, undefined otherwise.
 * A system admin reaches anybody but themselves who has a part in the conference (team and waiting
 * list too); everybody else only its participants they look after.
 */
async function manageableUser({
	ctx,
	conferenceId,
	userId
}: {
	ctx: ApiContext;
	conferenceId: string;
	userId: string;
}) {
	const caller = inPersonCaller(ctx);
	if (!caller) return undefined;
	if (!(await hasTeamPermission({ ctx, conferenceId, permission: 'manageAccounts' }))) {
		return undefined;
	}
	const conference = { id: conferenceId };
	return db.query.user.findFirst({
		where: {
			AND: [
				{ id: userId },
				lookedAfterBy({
					actor: { sub: caller.sub, isAdmin: isSystemAdmin(ctx) },
					roles: MANAGE_ACCOUNT_ROLES
				}),
				{
					OR: [
						participatesIn(conference),
						{ teamMember: { conferenceId } },
						{ waitingListEntry: { conferenceId } }
					]
				}
			]
		},
		columns: {
			id: true,
			email: true,
			givenName: true,
			familyName: true,
			locale: true,
			birthday: true
		}
	});
}

/** Whether the caller may manage the login of `userId` from `conferenceId`, for showing the tab. */
export async function canManageAccount(args: {
	ctx: ApiContext;
	conferenceId: string;
	userId: string;
}) {
	return !!(await manageableUser(args));
}

/**
 * Refuses (FORBIDDEN) an AI assistant and an impersonation, and (NOT_FOUND) unless the caller may
 * manage the login of `userId` from `conferenceId`. Returns the caller's id and the person.
 */
export async function assertCanManageAccount({
	ctx,
	conferenceId,
	userId
}: {
	ctx: ApiContext;
	conferenceId: string;
	userId: string;
}) {
	ctx.mustBeLoggedIn();
	const caller = inPersonCaller(ctx);
	if (!caller) {
		throw apiError({ code: 'FORBIDDEN', message: m.accountManagementOnlyInPerson() });
	}
	await assertTeamPermission({ ctx, conferenceId, permission: 'manageAccounts' });
	const person = await manageableUser({ ctx, conferenceId, userId });
	if (!person) throw apiError({ code: 'NOT_FOUND', message: m.accountManagementNotAllowed() });
	return { actorId: caller.sub, person };
}
