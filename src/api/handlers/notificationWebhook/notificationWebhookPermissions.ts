import type { ApiContext } from '#api/rumble';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';
import { assertOwnNotifications } from '#api/handlers/notification/notificationPermissions';
import { webhookById } from './notificationWebhookService';

/**
 * Who may do what with webhooks: they are their owner's alone, read and changed only by them, and
 * an AI assistant has none (`assertOwnNotifications`). The table has no abilities: nothing reads it
 * but the fields here, and a token never leaves the API.
 */

/** The caller's webhooks are theirs to keep: the caller's user id; FORBIDDEN for an assistant. */
export const assertOwnWebhooks = (ctx: ApiContext) => assertOwnNotifications(ctx);

/** One of the caller's webhooks; NOT_FOUND for anybody else's. */
export async function assertOwnWebhook({ ctx, id }: { ctx: ApiContext; id: string }) {
	const userId = assertOwnNotifications(ctx);
	const webhook = await webhookById(id);
	if (!webhook || webhook.userId !== userId) {
		throw apiError({ code: 'NOT_FOUND', message: m.webhookNotFound() });
	}
	return webhook;
}
