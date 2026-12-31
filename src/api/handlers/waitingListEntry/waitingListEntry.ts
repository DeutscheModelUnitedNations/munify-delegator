import { validated } from '#api/services/argSchemas';
import { mutationField, implementObject, implementQuery, implementCount } from '#api/rumble';
import { waitingListFormSchema } from '#lib/schemata/waitingListForm';
import {
	assertCanUpdateWaitingListEntry,
	registerWaitingListEntryAbilities
} from './waitingListEntryPermissions';
import { waitingListEntryPubsub } from '#api/pubsub';
import { createWaitingListEntry, updateWaitingListEntry } from './waitingListEntryService';
import { deleteIfAllowed } from '#api/services/authHelper/utils';
import { mcpTool } from '#api/mcp/mcpTool';

registerWaitingListEntryAbilities();

const WaitingListEntryRef = implementObject({ table: 'waitingListEntry' });
implementQuery({ table: 'waitingListEntry' });
implementCount({ table: 'waitingListEntry' });
mutationField('createWaitingListEntry', {
	description:
		"Puts the caller on the conference's waiting list. CONFLICT unless the conference is in preparation, the caller is not on it yet, and, having applied, the assignment is released and gave them no role.",
	type: WaitingListEntryRef,
	args: {
		conferenceId: 'ID',
		schoolId: {
			type: 'ID',
			nullable: true,
			description: "An existing school as the entrant's own; neither school argument for none."
		},
		schoolName: {
			type: 'String',
			nullable: true,
			description: 'The name of a school to find (ignoring case and spacing) or create.'
		},
		motivation: 'String',
		experience: 'String',
		requests: { type: 'String', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: waitingListFormSchema.loose() });
		const id = await createWaitingListEntry({
			conferenceId: args.conferenceId,
			userId: ctx.mustBeLoggedIn().sub,
			school: { schoolId: args.schoolId, schoolName: args.schoolName },
			texts: {
				motivation: args.motivation,
				experience: args.experience,
				requests: args.requests
			}
		});

		return id;
	}
});

mutationField('updateWaitingListEntry', {
	description:
		"Changes the given fields of a waiting list entry; the others stay as they are. The entrant may until they are given a seat, participant care at any time; hiding the entry is participant care's alone.",
	type: WaitingListEntryRef,
	args: {
		id: 'ID',
		schoolId: {
			type: 'ID',
			nullable: true,
			description: 'Both school arguments null removes the school; both left out keeps it.'
		},
		schoolName: {
			type: 'String',
			nullable: true,
			description: 'The name of a school to find (ignoring case and spacing) or create.'
		},
		motivation: { type: 'String', nullable: true },
		experience: { type: 'String', nullable: true },
		requests: { type: 'String', nullable: true },
		hidden: {
			type: 'Boolean',
			nullable: true,
			description: 'Hides the entry from the waiting list the team works through.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: {
				schoolName: waitingListFormSchema.shape.schoolName,
				motivation: waitingListFormSchema.shape.motivation.nullish(),
				experience: waitingListFormSchema.shape.experience.nullish(),
				requests: waitingListFormSchema.shape.requests
			}
		});
		await assertCanUpdateWaitingListEntry({ ctx, id: args.id, hidden: args.hidden });
		await updateWaitingListEntry({
			id: args.id,
			school: { schoolId: args.schoolId, schoolName: args.schoolName },
			texts: {
				motivation: args.motivation,
				experience: args.experience,
				requests: args.requests
			},
			hidden: args.hidden
		});

		return args.id;
	}
});

mcpTool({ mutation: 'updateWaitingListEntry', textArguments: ['schoolName'] });

mutationField('deleteWaitingListEntry', {
	description:
		'Takes an entry off the waiting list: the entrant until they are given a seat, participant care at any time.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await deleteIfAllowed({ ctx, table: 'waitingListEntry', id: args.id });
		waitingListEntryPubsub.removed();

		return true;
	}
});
