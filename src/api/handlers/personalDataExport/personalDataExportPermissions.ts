import type { ApiContext } from '#api/rumble';
import { apiError } from '#api/services/errors';
import { isSystemAdmin } from '#api/services/authHelper/rules';
import { callerUserId } from '#api/services/authHelper/utils';
import { m } from '#lib/paraglide/messages';

/**
 * Data exports (GDPR Art. 15) hold everything about a person across all conferences, so only
 * system admins make, see and download them: a request goes to the association, not to one
 * conference's team. Never an AI assistant (an MCP call carries no system role), and never while
 * impersonating (`isSystemAdmin` then needs both people to be admins; the target of an
 * impersonation by participant care is no admin).
 *
 * The table has no abilities: nothing reads it but the fields of `personalDataExport.ts`.
 */
export function assertCanExportPersonalData(ctx: ApiContext) {
	ctx.mustBeLoggedIn();
	const callerId = callerUserId(ctx);
	if (!callerId || ctx.oidc.impersonator || !isSystemAdmin(ctx)) {
		throw apiError({ code: 'FORBIDDEN', message: m.dataExportNotAllowed() });
	}
	return { callerId };
}
