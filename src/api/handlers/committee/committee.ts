import { validated } from '#api/services/argSchemas';
import { mutationField, implementObject, implementQuery, databaseEnum } from '#api/rumble';
import {
	assertCanCreateCommittee,
	assertCanDeleteCommittee,
	assertCanPlanCommitteeSeats,
	assertCanUpdateCommittee,
	registerCommitteeAbilities
} from './committeePermissions';
import {
	createCommittee,
	deleteCommittee,
	setCommitteeNationSeat,
	updateCommittee
} from './committeeService';
import { seatCountSchema } from '#api/handlers/seatPlanning/seatRules';
import { regionalBaselineArgsSchema } from './committeeRules';
import { mcpTool } from '#api/mcp/mcpTool';

registerCommitteeAbilities();

const CommitteeRef = implementObject({
	table: 'committee',
	search: { columns: ['name', 'abbreviation', 'id'] }
});
implementQuery({ table: 'committee' });

const regionalBaselineEnum = databaseEnum('regionalBaseline');
mutationField('createCommittee', {
	description: 'Adds a committee to the conference.',
	type: CommitteeRef,
	args: {
		conferenceId: 'ID',
		name: 'String',
		abbreviation: 'String',
		numOfSeatsPerDelegation: {
			type: 'Int',
			description: 'How many seats each nation has in it; at least one.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { numOfSeatsPerDelegation: seatCountSchema } });
		await assertCanCreateCommittee({ ctx, conferenceId: args.conferenceId });
		const createdId = await createCommittee(args);

		return createdId;
	}
});

mcpTool({ mutation: 'createCommittee', textArguments: ['name', 'abbreviation'] });

mutationField('updateCommittee', {
	description:
		'Changes the given fields of a committee; left out or `null` keeps a field, `null` clears the resolution headline. Seats per delegation below the members of one delegation assigned to it are refused with CONFLICT; lowering them drops the applications for its nations that no longer fit.',
	type: CommitteeRef,
	args: {
		id: 'ID',
		name: { type: 'String', nullable: true },
		abbreviation: { type: 'String', nullable: true },
		resolutionHeadline: { type: 'String', nullable: true },
		numOfSeatsPerDelegation: { type: 'Int', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { numOfSeatsPerDelegation: seatCountSchema.nullish() }
		});
		await assertCanUpdateCommittee({ ctx, id: args.id });
		await updateCommittee({ id: args.id, data: args });

		return args.id;
	}
});

mcpTool({
	mutation: 'updateCommittee',
	textArguments: ['name', 'abbreviation', 'resolutionHeadline']
});

mutationField('deleteCommittee', {
	description:
		'Deletes a committee with its agenda items; its resolutions stay without it, and nations it seated alone stop being offered. Refused with CONFLICT while somebody is assigned to it or one of its agenda items has papers.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		// TODO: Rumble abilities would allow us to do this in one query
		// we should rework so this is used properly
		// also the indirection throuh passed through function should be reduced -> The call could just happen right here
		await assertCanDeleteCommittee({ ctx, id: args.id });
		await deleteCommittee(args.id);

		return true;
	}
});

mcpTool({ mutation: 'deleteCommittee' });

mutationField('setCommitteeNationSeat', {
	description:
		"Sets (rather than toggles) whether a nation holds a seat in a committee, so that concurrent clicks of several people converge on the same state. The first seat makes the nation one of the conference's roles, the last one ends that unless a delegation holds it. Taking a seat away is refused with CONFLICT while members of the delegation holding the nation sit in the committee; an unknown nation is NOT_FOUND.",
	type: CommitteeRef,
	args: {
		committeeId: 'ID',
		nationAlpha3Code: { type: 'String', description: 'Any case.' },
		enabled: 'Boolean'
	},
	resolve: async ({ args, context: ctx }) => {
		const committee = await assertCanPlanCommitteeSeats({ ctx, committeeId: args.committeeId });
		await setCommitteeNationSeat({
			committee: { id: args.committeeId, conferenceId: committee.conferenceId },
			nationAlpha3Code: args.nationAlpha3Code,
			enabled: args.enabled
		});

		return args.committeeId;
	}
});

mcpTool({ mutation: 'setCommitteeNationSeat', textArguments: ['nationAlpha3Code'] });

mutationField('setCommitteeRegionalBaseline', {
	description:
		'Sets what the regional distribution of the committee is compared to in the seat planning. Manual targets are kept when switching to a template, so switching back restores them.',
	type: CommitteeRef,
	args: {
		committeeId: 'ID',
		baseline: regionalBaselineEnum,
		targets: {
			type: ['Int'],
			nullable: true,
			description:
				'One target per regional group; a manual baseline needs at least one above zero. Left out keeps the stored targets, which then have to suit the baseline.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: regionalBaselineArgsSchema });
		await assertCanPlanCommitteeSeats({ ctx, committeeId: args.committeeId });
		await updateCommittee({
			id: args.committeeId,
			data: { regionalBaseline: args.baseline, regionalBaselineTargets: args.targets }
		});

		return args.committeeId;
	}
});

mcpTool({ mutation: 'setCommitteeRegionalBaseline' });
