import { abilityBuilder, type ApiContext } from '#api/rumble';
import type { Context } from '#api/context';
import { isSystemAdmin, systemAdmin } from '#api/services/authHelper/rules';
import { callerFacts } from '#api/services/authHelper/callerFacts';
import { CONFERENCE_CONTENT_ROLES } from '#lib/helpers/teamRoles';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';

/**
 * The global documents every new conference copies (`docs/plans/digital-documents.md`): system
 * admins write them; the content roles of any conference read them, to add one to theirs.
 * Participants see their conference's copies, never the templates.
 */
export function registerDocumentTemplateAbilities() {
	abilityBuilder.documentTemplate.allow(['read', 'update', 'delete']).when(systemAdmin);
	abilityBuilder.documentTemplate.allow('read').when(contentRoleAnywhere);
}

/** Whether the caller holds a content role in any conference (never an AI assistant). */
async function contentRoleAnywhere(ctx: Context) {
	if (ctx.mcp) return undefined;
	const facts = await callerFacts(ctx);
	const contentRoles = new Set<string>(CONFERENCE_CONTENT_ROLES);
	const holds = facts.team.some((part) => part.roles.some((role) => contentRoles.has(role)));
	return holds ? ('allow' as const) : undefined;
}

/** Refuses (FORBIDDEN) anybody but a system admin, and every AI assistant. */
export function assertCanManageDocumentTemplates(ctx: ApiContext) {
	ctx.mustBeLoggedIn();
	if (ctx.mcp || !isSystemAdmin(ctx)) {
		throw apiError({ code: 'FORBIDDEN', message: m.accessDeniedSystemAdmin() });
	}
}
