import { db } from '#api/db/db';
import type { ApiContext } from '#api/rumble';
import { assertTeamPermission } from '#api/services/authHelper/rules';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';
import { assertOwnTeamMember } from '#api/handlers/notification/notificationPermissions';
import { assertOwnWebhook } from '#api/handlers/notificationWebhook/notificationWebhookPermissions';

/**
 * Who may follow agenda items: everybody on the team who may review papers (`reviewPapers`), any
 * agenda item of the conference, in their committee or another; each only for themselves, and
 * never an AI assistant (`assertOwnTeamMember`). Anybody may stop following. A webhook named for a
 * follow has to be the caller's own. The table has no abilities: nothing reads it but these fields.
 */

/** The agenda item and the conference it is in; NOT_FOUND for none. */
async function agendaItemOf(agendaItemId: string) {
	const item = await db.query.committeeAgendaItem.findFirst({
		where: { id: agendaItemId },
		columns: { id: true, title: true, committeeId: true },
		with: { committee: { columns: { conferenceId: true } } }
	});
	if (!item?.committee) throw apiError({ code: 'NOT_FOUND', message: m.agendaItemNotFound() });
	return { ...item, conferenceId: item.committee.conferenceId };
}

/** The caller's membership of a team whose agenda items they may follow; FORBIDDEN otherwise. */
export async function assertCanFollowIn({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	const member = await assertOwnTeamMember({ ctx, conferenceId });
	await assertTeamPermission({ ctx, conferenceId, permission: 'reviewPapers' });
	return { ...member, conferenceId };
}

/**
 * The caller may follow (and change how they follow) the agenda item: their membership and the
 * item. A `webhookId` given has to name one of their own webhooks (NOT_FOUND otherwise).
 */
export async function assertCanFollowAgendaItem({
	ctx,
	agendaItemId,
	webhookId
}: {
	ctx: ApiContext;
	agendaItemId: string;
	webhookId?: string | null;
}) {
	const agendaItem = await agendaItemOf(agendaItemId);
	const member = await assertCanFollowIn({ ctx, conferenceId: agendaItem.conferenceId });
	if (webhookId) await assertOwnWebhook({ ctx, id: webhookId });
	return { member, agendaItem };
}

/** The caller's membership of the agenda item's team, to stop following it. */
export async function assertCanUnfollowAgendaItem({
	ctx,
	agendaItemId
}: {
	ctx: ApiContext;
	agendaItemId: string;
}) {
	const agendaItem = await agendaItemOf(agendaItemId);
	return assertOwnTeamMember({ ctx, conferenceId: agendaItem.conferenceId });
}
