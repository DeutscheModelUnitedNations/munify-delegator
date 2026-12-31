import { abilities, type ApiContext } from '#api/rumble';
import { assertTeamPermission, systemAdmin } from '#api/services/authHelper/rules';
import { callerUserId, grantWhere, callerAsParticipant } from '#api/services/authHelper/utils';

export function registerSearchHistoryAbilities() {
	abilities.searchHistory.allow(['read', 'update', 'delete']).when(systemAdmin);
	// Everyone reads their own search history, from any of their devices. Nobody but a system admin
	// updates or deletes it: `recordSearch` writes it.
	abilities.searchHistory.allow('read').when(({ context: ctx }) => {
		const id = callerUserId(ctx);
		return grantWhere(id ? { userId: id } : undefined);
	});
}

/**
 * Refuses (FORBIDDEN) unless the caller holds `useTeamTools` (every team role) in the conference,
 * whose search this is. Returns the caller's id, whose history the search goes into.
 */
export async function assertCanRecordSearch({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	await assertTeamPermission({ ctx, conferenceId, permission: 'useTeamTools' });
	return { userId: callerAsParticipant(ctx) };
}
