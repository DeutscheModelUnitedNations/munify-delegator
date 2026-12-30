import { validated } from '#api/services/argSchemas';
import { mutationField, implementObject, implementQuery } from '#api/rumble';
import { seatCountSchema } from '#api/handlers/seatPlanning/seatRules';
import {
	assertCanCreateConferenceRole,
	assertCanDeleteConferenceRole,
	assertCanUpdateConferenceRole,
	registerConferenceRoleAbilities
} from './conferenceRolePermissions';
import {
	createCustomRole,
	createNonStateActor,
	deleteCustomRole,
	deleteNonStateActor,
	updateConferenceRole
} from './conferenceRoleService';
import { customRoleSeatsSchema, nonStateActorUpdateData } from './plannedRoleRules';
import { mcpTool } from '#api/mcp/mcpTool';
import { iconArgSchema } from '#api/services/iconName';

registerConferenceRoleAbilities();

const ConferenceRoleRef = implementObject({ table: 'conferenceRole' });
implementQuery({ table: 'conferenceRole' });

const iconDescription =
	'A Phosphor icon name (such as `leaf`), see phosphoricons.com; empty or left out shows none.';

/** What every role the seat planning creates names: its conference, name, icon and seats. */
const plannedRoleArgs = {
	conferenceId: 'ID',
	name: 'String',
	icon: { type: 'String', nullable: true, description: iconDescription },
	seatAmount: { type: 'Int', description: 'How many people the role seats.' }
} as const;

mutationField('createNonStateActor', {
	description:
		'Adds a non-state actor to the conference, with how many seats it has. A name or abbreviation another role of the conference has is refused with CONFLICT.',
	type: ConferenceRoleRef,
	args: { ...plannedRoleArgs, abbreviation: 'String', description: 'String' },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { icon: iconArgSchema, seatAmount: seatCountSchema }
		});
		await assertCanCreateConferenceRole({ ctx, conferenceId: args.conferenceId });
		const createdId = await createNonStateActor(args);

		return createdId;
	}
});

mcpTool({
	mutation: 'createNonStateActor',
	textArguments: ['abbreviation', 'name', 'description', 'icon']
});

mutationField('updateNonStateActor', {
	description:
		'Changes the given fields of a non-state actor; left out or `null` keeps a field, an empty `icon` clears the icon. Lowering its seats drops the applications that no longer fit; lowering them below the members of the delegation assigned to it is refused with CONFLICT. A name or abbreviation another role of the conference has is refused with CONFLICT.',
	type: ConferenceRoleRef,
	args: {
		id: 'ID',
		name: { type: 'String', nullable: true },
		abbreviation: { type: 'String', nullable: true },
		description: { type: 'String', nullable: true },
		icon: { type: 'String', nullable: true, description: iconDescription },
		seatAmount: { type: 'Int', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const { id, ...args } = validated({
			args: sent,
			each: { icon: iconArgSchema, seatAmount: seatCountSchema.nullish() }
		});
		const before = await assertCanUpdateConferenceRole({ ctx, id, kind: 'NON_STATE_ACTOR' });
		await updateConferenceRole({ before, data: nonStateActorUpdateData(args) });

		return id;
	}
});

mcpTool({
	mutation: 'updateNonStateActor',
	textArguments: ['abbreviation', 'name', 'description', 'icon']
});

mutationField('deleteNonStateActor', {
	description:
		'Deletes a non-state actor, together with the applications for it and its place in the assignment draft. Refused with CONFLICT while a delegation is assigned to it.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanDeleteConferenceRole({ ctx, id: args.id, kind: 'NON_STATE_ACTOR' });
		await deleteNonStateActor(args.id);

		return true;
	}
});

mcpTool({ mutation: 'deleteNonStateActor' });

mutationField('createCustomRole', {
	description:
		'Adds a custom role for single participants, such as the press, with how many it seats. A name another role of the conference has is refused with CONFLICT.',
	type: ConferenceRoleRef,
	args: {
		...plannedRoleArgs,
		description: { type: 'String', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { icon: iconArgSchema, seatAmount: customRoleSeatsSchema }
		});
		await assertCanCreateConferenceRole({ ctx, conferenceId: args.conferenceId });
		const createdId = await createCustomRole(args);

		return createdId;
	}
});

mcpTool({ mutation: 'createCustomRole', textArguments: ['name', 'description', 'icon'] });

mutationField('updateCustomRole', {
	description:
		'Changes the given fields of a custom role; left out keeps a field, `null` clears the description or icon, an empty name keeps the old one. Seats below the people already holding it are refused with CONFLICT, as is a name another role of the conference has.',
	type: ConferenceRoleRef,
	args: {
		id: 'ID',
		name: { type: 'String', nullable: true },
		description: { type: 'String', nullable: true },
		icon: { type: 'String', nullable: true, description: iconDescription },
		seatAmount: { type: 'Int', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const { id, ...data } = validated({
			args: sent,
			each: { icon: iconArgSchema, seatAmount: customRoleSeatsSchema.nullish() }
		});
		const before = await assertCanUpdateConferenceRole({ ctx, id, kind: 'CUSTOM' });
		await updateConferenceRole({
			before,
			data: {
				name: data.name || undefined,
				description: data.description,
				icon: data.icon,
				seatAmount: data.seatAmount ?? undefined
			}
		});

		return id;
	}
});

mcpTool({ mutation: 'updateCustomRole', textArguments: ['name', 'description', 'icon'] });

mutationField('deleteCustomRole', {
	description:
		'Deletes a custom role, together with the wishes for it and its place in the assignment draft. Refused with CONFLICT while somebody holds it.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanDeleteConferenceRole({ ctx, id: args.id, kind: 'CUSTOM' });
		await deleteCustomRole(args.id);

		return true;
	}
});

mcpTool({ mutation: 'deleteCustomRole' });
