import { db } from '#api/db/db';
import type { ApiContext } from '#api/rumble';
import { apiError } from '#api/services/errors';
import { assertOwnScannerAccesses } from '#api/handlers/scannerAccess/scannerAccessPermissions';
import { m } from '#lib/paraglide/messages';

/**
 * The pages a person's scanners delivered that came to nobody are theirs alone, like their scanner logins:
 * they had the paper in hand. Nobody else reads them (a system admin only by impersonating them), and no AI
 * assistant: the pages are other people's documents. The table has no abilities.
 */

/** The caller, whose queue it is; FORBIDDEN for an AI assistant. */
export function assertCanReadUnassignedScans(ctx: ApiContext) {
	return assertOwnScannerAccesses(ctx);
}

/** The caller, whose queue it is, once the page is in it; NOT_FOUND otherwise. */
export async function assertCanDismissUnassignedScan({ ctx, id }: { ctx: ApiContext; id: string }) {
	const { userId } = assertOwnScannerAccesses(ctx);
	const page = await db.query.unassignedScan.findFirst({
		where: { id, userId },
		columns: { id: true }
	});
	if (!page) throw apiError({ code: 'NOT_FOUND', message: m.deleteNotFoundOrForbidden() });
	return { userId };
}
