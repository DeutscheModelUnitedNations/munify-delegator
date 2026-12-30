import { validated } from '#api/services/argSchemas';
import { mutationField, implementObject, implementQuery, implementCount } from '#api/rumble';
import { applicationFormSchema } from '#lib/schemata/applicationForm';
import { applicationArgs, applicationArgSchemas } from '#api/services/registration/applicationArgs';
import {
	createAssignedSingleParticipant,
	registerSingleParticipant,
	updateSingleParticipantApplication
} from './singleParticipantService';
import {
	assertCanCreateAppliedSingleParticipant,
	assertCanCreateSingleParticipant,
	assertCanUpdateSingleParticipant,
	registerSingleParticipantAbilities
} from './singleParticipantPermissions';
import { byParticipantCareOf } from '#api/services/authHelper/rules';
import { singleParticipantPubsub } from '#api/pubsub';
import { deleteIfAllowed } from '#api/services/authHelper/utils';
import {
	APPLICATION_BLOCKERS_DESCRIPTION,
	ApplicationBlockerRef,
	resolveApplicationBlockers
} from '#api/handlers/plausibility/plausibility';
import { singleParticipantApplicationPeople } from '#api/services/registration/applicationReadiness';

registerSingleParticipantAbilities();

const SingleParticipantRef = implementObject({
	table: 'singleParticipant',
	fields: (t) => ({
		applicationBlockers: t.field({
			type: [ApplicationBlockerRef],
			description: APPLICATION_BLOCKERS_DESCRIPTION,
			resolve: resolveApplicationBlockers((singleParticipantId) =>
				singleParticipantApplicationPeople({ singleParticipantId })
			)
		})
	})
});
implementQuery({ table: 'singleParticipant' });
implementCount({ table: 'singleParticipant' });
mutationField('createSingleParticipant', {
	description:
		'Registers the caller as a single participant applying for a custom role, with their own school. An existing registration in the conference that is not sent in yet is updated instead. CONFLICT outside the registration window (for a new one), when already sent in, or when the caller takes part in the conference otherwise.',
	type: SingleParticipantRef,
	args: {
		conferenceId: 'ID',
		roleId: { type: 'ID', description: 'A custom role of the conference to apply for.' },
		...applicationArgs
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: applicationArgSchemas });
		const { callerId } = assertCanCreateSingleParticipant(ctx);
		const id = await registerSingleParticipant({ userId: callerId, args });

		return id;
	}
});

mutationField('updateSingleParticipant', {
	description:
		"Changes a single participant's application in one go: the texts, the roles applied for and whether it is sent in; arguments left out stay as they are. Sending it in is refused with CONFLICT unless it has enough roles and both texts after this update, within the registration window, and the plausibility checks find nothing about the person (`applicationBlockers`) - which participant care may override.",
	type: SingleParticipantRef,
	args: {
		id: 'ID',
		experience: { type: 'String', nullable: true, description: '`null` clears it.' },
		motivation: { type: 'String', nullable: true, description: '`null` clears it.' },
		applyForRolesIdList: {
			type: ['ID'],
			nullable: true,
			description: 'Custom roles of the conference to add to the roles applied for.'
		},
		unApplyForRolesIdList: {
			type: ['ID'],
			nullable: true,
			description: 'Roles to take off the roles applied for.'
		},
		applied: {
			type: 'Boolean',
			nullable: true,
			description: 'Sends the application (true) or takes it back (false).'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: {
				experience: applicationFormSchema.shape.experience,
				motivation: applicationFormSchema.shape.motivation
			}
		});
		const { conferenceId } = await assertCanUpdateSingleParticipant({ ctx, id: args.id });
		await updateSingleParticipantApplication({
			...args,
			byParticipantCare: await byParticipantCareOf({ ctx, conferenceId })
		});

		return args.id;
	}
});

mutationField('deleteSingleParticipant', {
	description:
		"Withdraws a single participant's registration: the participant until it is sent in, participant care at any time.",
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await deleteIfAllowed({ ctx, table: 'singleParticipant', id: args.id });
		singleParticipantPubsub.removed();

		return true;
	}
});

mutationField('createAppliedSingleParticipant', {
	description:
		'Participant care placing a user straight into a custom role as a single participant, bypassing the application. A registration of the user without a role (a rejected application, e.g. of someone seated from the waiting list) is cleared first; a user whose registration holds a role, a supervisor or a team member is refused with CONFLICT.',
	type: SingleParticipantRef,
	args: {
		userId: 'ID',
		conferenceId: 'ID',
		roleId: { type: 'ID', description: 'A custom role of the conference.' }
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanCreateAppliedSingleParticipant({ ctx, conferenceId: args.conferenceId });
		const id = await createAssignedSingleParticipant(args);

		return id;
	}
});
