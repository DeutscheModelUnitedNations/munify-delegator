import { mutationField, implementObject, implementQuery, databaseEnum } from '#api/rumble';
import { db } from '#api/db/db';
import { deleteIfAllowed } from '#api/services/authHelper/utils';
import { teamFunctionPubsub, teamMemberPubsub } from '#api/pubsub';
import {
	assertCanGiveTeamFunction,
	registerTeamFunctionAbilities
} from './teamFunctionPermissions';
import { giveTeamFunction } from './teamFunctionService';

registerTeamFunctionAbilities();

const TeamFunctionRef = implementObject({ table: 'teamFunction' });
const teamFunctionKindEnum = databaseEnum('teamFunctionKind');
implementQuery({ table: 'teamFunction' });

mutationField('giveTeamFunction', {
	description:
		"Gives a team member a function: `CHAIR` or `CONSULTANT` in a committee of their conference, `ROLE_SUPPORT` for one of its custom roles (`roleId`), or `TRUSTED_PERSON` for the whole conference (without either). Whoever holds a function answers its inbox in the chats: a committee's chairs or consultants theirs, whoever looks after a custom role its own, the trusted persons their shared one and each their own; chairs, consultants and whoever looks after a role are in the group of their committee or role. A new function sends its holder the kickoff mail (and Slack message) about their notifications. Project management and team coordinators only (FORBIDDEN otherwise); INVALID_INPUT for a committee or role of another conference, a role that is not a custom one, a committee function without a committee, a role function without a role and a trusted person with either.",
	type: TeamFunctionRef,
	args: {
		teamMemberId: 'ID',
		committeeId: { type: 'ID', nullable: true },
		roleId: { type: 'ID', nullable: true, description: 'The custom role of a `ROLE_SUPPORT`.' },
		kind: teamFunctionKindEnum
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanGiveTeamFunction({ ctx, teamMemberId: args.teamMemberId });
		const id = await giveTeamFunction({
			teamMemberId: args.teamMemberId,
			committeeId: args.committeeId ?? null,
			roleId: args.roleId ?? null,
			kind: args.kind,
			origin: ctx.requestUrl().origin
		});
		return id;
	}
});

mutationField('removeTeamFunction', {
	description:
		'Takes a function away from a team member. Project management and team coordinators only (NOT_FOUND otherwise).',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		// whose function it was, to announce them: their rows show what they hold
		const held = await db.query.teamFunction.findFirst({
			where: { id: args.id },
			columns: { teamMemberId: true }
		});
		await deleteIfAllowed({ ctx, table: 'teamFunction', id: args.id });
		teamFunctionPubsub.removed();
		if (held) teamMemberPubsub.updated(held.teamMemberId);
		return true;
	}
});
