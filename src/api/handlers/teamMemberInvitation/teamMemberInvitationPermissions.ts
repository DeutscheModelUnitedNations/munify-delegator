import { allowed } from '#api/services/authHelper/utils';
import { abilities, type ApiContext } from '#api/rumble';
import { db } from '#api/db/db';
import {
	PROJECT_MANAGEMENT_ROLES,
	assertTeamPermission,
	isTeamMemberOfConference,
	systemAdmin,
	type TeamRole
} from '#api/services/authHelper/rules';
import { liveRule } from '#api/services/authHelper/callerFacts';
import { assertCanGrantTeamRole } from '#api/handlers/teamMember/teamMemberPermissions';
import { assertFindFirstExists } from '#api/services/rows';
import { m } from '#lib/paraglide/messages';
import { actingUserId } from '#api/services/authHelper/utils';

export function registerTeamMemberInvitationAbilities() {
	abilities.teamMemberInvitation.allow(['read', 'update', 'delete']).when(systemAdmin);

	// Nobody reads the token: only its hash is stored, and nothing in the app needs even that back.
	const WITHOUT_TOKEN = { token: false };

	// Project management reads, updates and deletes every invitation of its conference.
	abilities.teamMemberInvitation.allow(['read', 'update', 'delete']).when(
		liveRule((args) => {
			const team = isTeamMemberOfConference({ ...args, roles: PROJECT_MANAGEMENT_ROLES });
			return team ? { where: team, columns: WITHOUT_TOKEN } : undefined;
		})
	);

	// Team coordinators read, update and delete the invitations of their conference to any role but
	// project management, which they may not hand out (`assertCanGrantTeamRole`).
	abilities.teamMemberInvitation.allow(['read', 'update', 'delete']).when(
		liveRule((args) => {
			const team = isTeamMemberOfConference({ ...args, roles: ['TEAM_COORDINATOR'] });
			return team
				? {
						where: { ...team, role: { ne: 'PROJECT_MANAGEMENT' as const } },
						columns: WITHOUT_TOKEN
					}
				: undefined;
		})
	);
}

/**
 * Refuses (FORBIDDEN) unless the caller holds `manageTeam` (project management, team coordinators)
 * in the conference: may invite people to its team at all. Which role they may hand out is checked
 * on top (`partitionGrantableInvitations`). Returns the caller's id, who is recorded as the inviter.
 */
export async function assertCanManageInvitations({
	ctx,
	conferenceId
}: {
	ctx: ApiContext;
	conferenceId: string;
}) {
	await assertTeamPermission({ ctx, conferenceId, permission: 'manageTeam' });
	return { callerId: actingUserId(ctx) };
}

/**
 * Splits invitations into those whose role the caller may hand out on the conference's team
 * (`assertCanGrantTeamRole`: project management only by project management) and the refused
 * addresses, each with the reason.
 */
export async function partitionGrantableInvitations({
	ctx,
	conferenceId,
	invitations
}: {
	ctx: ApiContext;
	conferenceId: string;
	invitations: { email: string; role: TeamRole }[];
}) {
	const refusals = new Map<TeamRole, string | undefined>();
	for (const role of new Set(invitations.map((invitation) => invitation.role))) {
		refusals.set(
			role,
			await assertCanGrantTeamRole({ ctx, conferenceId, role }).then(
				() => undefined,
				(error: unknown) => (error instanceof Error ? error.message : m.unknownError())
			)
		);
	}

	return {
		grantable: invitations.filter((invitation) => !refusals.get(invitation.role)),
		refused: invitations.flatMap((invitation) => {
			const error = refusals.get(invitation.role);
			return error ? [{ email: invitation.email.trim(), error }] : [];
		})
	};
}

/**
 * Refuses (NOT_FOUND) unless the caller's update ability reaches the invitation: project management
 * for every invitation of its conference, team coordinators for those to any role but project
 * management. Returns it.
 */
export async function assertCanUpdateInvitation({
	ctx,
	invitationId
}: {
	ctx: ApiContext;
	invitationId: string;
}) {
	return db.query.teamMemberInvitation
		.findFirst({
			where: await allowed({
				ctx,
				table: 'teamMemberInvitation',
				action: 'update',
				where: { id: invitationId }
			}),
			columns: {
				id: true,
				conferenceId: true,
				email: true,
				role: true,
				revokedAt: true,
				usedAt: true
			}
		})
		.then(assertFindFirstExists);
}
