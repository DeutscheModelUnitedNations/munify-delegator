import { db } from '#api/db/db';
import { enum_, object, countQuery, query, schemaBuilder } from '#api/rumble';
import { assertFindFirstExists } from '@m1212e/rumble';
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

const TeamMemberRef = object({ table: 'teamMember' });
const teamRoleEnum = enum_({ tsName: 'teamRole' });
query({ table: 'teamMember' });
countQuery({ table: 'teamMember' });

const TeamKickoffCounts = schemaBuilder.simpleObject('TeamKickoffCounts', {
	description: 'How sending the kickoff by hand went.',
	fields: (t) => ({
		mailed: t.int({ description: 'Members the mail went out to.' }),
		onSlack: t.int({ description: 'Members told on Slack as well.' }),
		failed: t.int({ description: 'Members the mail could not be sent to.' })
	})
});

schemaBuilder.mutationFields((t) => ({
	updateTeamMemberRole: t.drizzleField({
		description:
			'Gives a team member another role. Project management changes anybody on its team; team coordinators anybody but project management, and never to project management. NOT_FOUND for a member the caller may not change, FORBIDDEN for a role they may not hand out, CONFLICT for demoting the last project management (only a system admin may).',
		type: TeamMemberRef,
		args: {
			id: t.arg.id({ required: true }),
			role: t.arg({ type: teamRoleEnum, required: true })
		},
		resolve: async (query, _root, args, ctx) => {
			await assertCanChangeTeamRole({ ctx, id: args.id, role: args.role });
			await changeTeamRole({
				id: args.id,
				role: args.role,
				keepProjectManagement: mustKeepProjectManagement(ctx)
			});

			return db.query.teamMember
				.findFirst(
					query(
						(await ctx.abilities.teamMember.filter('read')).merge({ where: { id: args.id } }).query
							.single
					)
				)
				.then(assertFindFirstExists);
		}
	}),

	sendTeamKickoff: t.field({
		description:
			"Sends team members the kickoff: by mail, and on Slack where the conference's workspace knows them, what DELEGATOR notifies them about, how it reaches them right now (their own settings), when, whether Slack finds them and where they change it. Sent on its own when somebody gets a function; this sends it again by hand. Project management and team coordinators only (FORBIDDEN otherwise); NOT_FOUND for a member not on the conference's team; INVALID_INPUT for none or more than 200.",
		type: TeamKickoffCounts,
		args: {
			conferenceId: t.arg.id({ required: true }),
			teamMemberIds: t.arg.idList({ required: true }).validate(kickoffMembersSchema)
		},
		resolve: async (_root, args, ctx) => {
			await assertCanSendTeamKickoffs({ ctx, conferenceId: args.conferenceId });
			return sendTeamKickoffs({
				conferenceId: args.conferenceId,
				teamMemberIds: args.teamMemberIds,
				sentById: callerUserId(ctx) ?? null,
				origin: ctx.requestUrl().origin
			});
		}
	}),

	deleteTeamMember: t.field({
		description:
			"Removes someone from the conference's team: project management anybody, team coordinators anybody but project management. NOT_FOUND otherwise; CONFLICT for the last project management (only a system admin may remove them).",
		type: 'Boolean',
		args: { id: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => {
			await assertCanRemoveTeamMember({ ctx, id: args.id });
			await removeTeamMember({
				id: args.id,
				keepProjectManagement: mustKeepProjectManagement(ctx)
			});
			return true;
		}
	})
}));
