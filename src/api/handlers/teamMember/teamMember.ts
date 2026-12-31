import { validated } from '#api/services/argSchemas';
import {
	mutationField,
	implementObject,
	implementQuery,
	implementCount,
	objectType,
	databaseEnum
} from '#api/rumble';
import { callerUserId } from '#api/services/authHelper/utils';
import { kickoffMembersSchema, sendTeamKickoffs } from '#api/handlers/notification/teamKickoff';
import {
	assertCanChangeTeamRole,
	assertCanRemoveTeamMember,
	assertCanSendTeamKickoffs,
	mustKeepProjectManagement,
	registerTeamMemberAbilities
} from './teamMemberPermissions';
import { changeTeamRole, removeTeamMember } from './teamMemberService';

registerTeamMemberAbilities();

const TeamMemberRef = implementObject({ table: 'teamMember' });
const teamRoleEnum = databaseEnum('teamRole');
implementQuery({ table: 'teamMember' });
implementCount({ table: 'teamMember' });

const TeamKickoffCounts = objectType('TeamKickoffCounts', {
	description: 'How sending the kickoff by hand went.',
	fields: {
		mailed: { type: 'Int', description: 'Members the mail went out to.' },
		onSlack: { type: 'Int', description: 'Members told on Slack as well.' },
		failed: { type: 'Int', description: 'Members the mail could not be sent to.' }
	}
});

mutationField('updateTeamMemberRole', {
	description:
		'Gives a team member another role. Project management changes anybody on its team; team coordinators anybody but project management, and never to project management. NOT_FOUND for a member the caller may not change, FORBIDDEN for a role they may not hand out, CONFLICT for demoting the last project management (only a system admin may).',
	type: TeamMemberRef,
	args: { id: 'ID', role: teamRoleEnum },
	resolve: async ({ args, context: ctx }) => {
		await assertCanChangeTeamRole({ ctx, id: args.id, role: args.role });
		await changeTeamRole({
			id: args.id,
			role: args.role,
			keepProjectManagement: mustKeepProjectManagement(ctx)
		});

		return args.id;
	}
});

mutationField('sendTeamKickoff', {
	description:
		"Sends team members the kickoff: by mail, and on Slack where the conference's workspace knows them, what DELEGATOR notifies them about, how it reaches them right now (their own settings), when, whether Slack finds them and where they change it. Sent on its own when somebody gets a function; this sends it again by hand. Project management and team coordinators only (FORBIDDEN otherwise); NOT_FOUND for a member not on the conference's team; INVALID_INPUT for none or more than 200.",
	type: TeamKickoffCounts,
	args: { conferenceId: 'ID', teamMemberIds: ['ID'] },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { teamMemberIds: kickoffMembersSchema } });
		await assertCanSendTeamKickoffs({ ctx, conferenceId: args.conferenceId });
		return sendTeamKickoffs({
			conferenceId: args.conferenceId,
			teamMemberIds: args.teamMemberIds,
			sentById: callerUserId(ctx) ?? null,
			origin: ctx.requestUrl().origin
		});
	}
});

mutationField('deleteTeamMember', {
	description:
		"Removes someone from the conference's team: project management anybody, team coordinators anybody but project management. NOT_FOUND otherwise; CONFLICT for the last project management (only a system admin may remove them).",
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanRemoveTeamMember({ ctx, id: args.id });
		await removeTeamMember({
			id: args.id,
			keepProjectManagement: mustKeepProjectManagement(ctx)
		});
		return true;
	}
});
