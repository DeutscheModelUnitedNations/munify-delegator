import { abilityBuilder, type ApiContext } from '#api/rumble';
import {
	assertTeamPermission,
	isOwnUser,
	isSystemAdmin,
	isTeamMemberOfConference,
	PROJECT_MANAGEMENT_ROLES,
	systemAdmin,
	type TeamRole
} from '#api/services/authHelper/rules';
import { liveWhere } from '#api/services/authHelper/callerFacts';
import { callerUserId, grantWhere } from '#api/services/authHelper/utils';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';
import { rolesWithTeamPermission } from '#lib/helpers/teamRoles';

export function registerMcpAuditEntryAbilities() {
	abilityBuilder.mcpAuditEntry.allow(['read', 'update', 'delete']).when(systemAdmin);
	// Project management reads what assistants did in its conference. Nobody changes the log: the
	// MCP server writes it.
	abilityBuilder.mcpAuditEntry
		.allow('read')
		.when(
			liveWhere((args) => isTeamMemberOfConference({ ...args, roles: PROJECT_MANAGEMENT_ROLES }))
		);
	// Everyone reads what their own assistant did (their account page), in every conference.
	abilityBuilder.mcpAuditEntry.allow('read').when((ctx) => grantWhere(isOwnUser(ctx)));
}

/**
 * Refuses (FORBIDDEN) unless the caller holds `manageConference` (project management) in the
 * conference: switching AI assistants' access on or off is the leadership's decision.
 */
export function assertCanSetMcpEnabled({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	return assertTeamPermission({ ctx, conferenceId, permission: 'manageConference' });
}

/**
 * The caller of `myAiAssistantConferences`, who lists their own conferences: whose they are and
 * whether they see every conference (a system admin). FORBIDDEN for an AI assistant, which has
 * `whoami` for that.
 */
export function assertOwnAiAssistantConferences(ctx: ApiContext) {
	ctx.mustBeLoggedIn();
	const userId = callerUserId(ctx);
	if (!userId) throw apiError({ code: 'FORBIDDEN', message: m.aiAccessNotForAssistants() });
	return { userId, isAdmin: isSystemAdmin(ctx) };
}

/**
 * Whether somebody holding `teamRoles` in a conference may switch AI assistants there
 * (`manageConference`, as `assertCanSetMcpEnabled`); a system admin always may.
 */
export function canSwitchMcp({
	isAdmin,
	teamRoles
}: {
	isAdmin: boolean;
	teamRoles: readonly TeamRole[];
}) {
	if (isAdmin) return true;
	const roles = rolesWithTeamPermission('manageConference');
	return roles === undefined
		? teamRoles.length > 0
		: teamRoles.some((role) => roles.includes(role));
}
