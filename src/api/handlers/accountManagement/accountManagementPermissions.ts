import { m } from '#lib/paraglide/messages';
import { logger } from '#lib/logger';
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
import { managementApiConfigured } from '#api/services/oidc/managementApi';
import { ProviderAccountError, providerSystemRoles } from '#api/services/oidc/providerAccount';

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
 * list too); everybody else only its participants they look after. Nobody reaches an account that
 * held a system role at its last sign-in (`lookedAfterBy`).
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
	if (!(await manageableUser(args))) return false;
	return (await systemRolesAtProvider(args.userId)) === 'none';
}

/**
 * Whether the account holds a system role at the provider now: `held`, `none`, or `unknown` when
 * the provider cannot be asked. The stored roles (`lookedAfterBy`) are those of the last sign-in;
 * a role given since must not slip through until the next one. Without Management API credentials
 * nothing can be changed at the provider, so there is nothing to protect; nor for an account the
 * provider does not have, which holds no role there (every change to it answers NOT_FOUND).
 */
export async function systemRolesAtProvider(userId: string): Promise<'held' | 'none' | 'unknown'> {
	if (!managementApiConfigured()) return 'none';
	try {
		const roles = await providerSystemRoles(userId);
		return roles && roles.length > 0 ? 'held' : 'none';
	} catch (error) {
		if (error instanceof ProviderAccountError && error.gone) return 'none';
		logger.warn('Reading the roles of an account failed', { error });
		return 'unknown';
	}
}

/**
 * Refuses (FORBIDDEN) an AI assistant and an impersonation, and (NOT_FOUND) unless the caller may
 * manage the login of `userId` from `conferenceId` and the account holds no system role at the
 * provider (CONFLICT when the provider cannot say). Returns the caller's id and the person.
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
	const roles = await systemRolesAtProvider(userId);
	if (roles === 'held') {
		throw apiError({ code: 'NOT_FOUND', message: m.accountManagementNotAllowed() });
	}
	if (roles === 'unknown') {
		throw apiError({ code: 'CONFLICT', message: m.accountProviderRefused() });
	}
	return { actorId: caller.sub, person };
}
