import type { ApiContext } from '#api/rumble';
import { assertOwnNotifications } from '#api/handlers/notification/notificationPermissions';
import { assertOwnWebhook } from '#api/handlers/notificationWebhook/notificationWebhookPermissions';

/**
 * Who may read and change how changes on reviewed papers reach somebody: everybody their own, never
 * an AI assistant (`assertOwnNotifications`). A webhook named has to be the caller's own
 * (NOT_FOUND otherwise). The table has no abilities: nothing reads it but these fields.
 */
export async function assertCanChangeReviewedPaperSetting({
	ctx,
	webhookId
}: {
	ctx: ApiContext;
	webhookId?: string | null;
}) {
	const userId = assertOwnNotifications(ctx);
	if (webhookId) await assertOwnWebhook({ ctx, id: webhookId });
	return userId;
}
