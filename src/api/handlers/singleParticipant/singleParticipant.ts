import { applicationFormSchema } from '#lib/schemata/applicationForm';
import { db } from '#api/db/db';
import { object, countQuery, query, schemaBuilder, type ApiContext } from '#api/rumble';
import { applicationArgs } from '#api/services/registration/applicationArgs';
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
import { assertFindFirstExists } from '@m1212e/rumble';
import { byParticipantCareOf } from '#api/services/authHelper/rules';
import { singleParticipantPubsub } from '#api/pubsub';
import { deleteIfAllowed } from '#api/services/authHelper/utils';
import { refreshCallerAbilities } from '#api/services/authHelper/callerFacts';
import {
	APPLICATION_BLOCKERS_DESCRIPTION,
	ApplicationBlockerRef,
	resolveApplicationBlockers
} from '#api/handlers/plausibility/plausibility';
import { singleParticipantApplicationPeople } from '#api/services/registration/applicationReadiness';

registerSingleParticipantAbilities();

const SingleParticipantRef = object({
	table: 'singleParticipant',
	adjust: (t) => ({
		applicationBlockers: t.field({
			type: [ApplicationBlockerRef],
			description: APPLICATION_BLOCKERS_DESCRIPTION,
			resolve: resolveApplicationBlockers((singleParticipantId) =>
				singleParticipantApplicationPeople({ singleParticipantId })
			)
		})
	})
});
query({ table: 'singleParticipant' });
countQuery({ table: 'singleParticipant' });

/**
 * The single participant `id` as far as the caller may read it once the mutation has written it
 * (`refreshCallerAbilities`), for a `drizzleField` to answer with.
 */
async function readableSingleParticipant({ ctx, id }: { ctx: ApiContext; id: string }) {
	await refreshCallerAbilities(ctx);
	return (await ctx.abilities.singleParticipant.filter('read')).merge({ where: { id } }).query
		.single;
}

schemaBuilder.mutationFields((t) => ({
	createSingleParticipant: t.drizzleField({
		description:
			'Registers the caller as a single participant applying for a custom role, with their own school. An existing registration in the conference that is not sent in yet is updated instead. CONFLICT outside the registration window (for a new one), when already sent in, or when the caller takes part in the conference otherwise.',
		type: SingleParticipantRef,
		args: {
			conferenceId: t.arg.id({ required: true }),
			roleId: t.arg.id({
				required: true,
				description: 'A custom role of the conference to apply for.'
			}),
			...applicationArgs(t.arg)
		},
		resolve: async (query, _root, args, ctx) => {
			const { callerId } = assertCanCreateSingleParticipant(ctx);
			const id = await registerSingleParticipant({ userId: callerId, args });

			return db.query.singleParticipant
				.findFirst(query(await readableSingleParticipant({ ctx, id })))
				.then(assertFindFirstExists);
		}
	}),

	updateSingleParticipant: t.drizzleField({
		description:
			"Changes a single participant's application in one go: the texts, the roles applied for and whether it is sent in; arguments left out stay as they are. Sending it in is refused with CONFLICT unless it has enough roles and both texts after this update, within the registration window, and the plausibility checks find nothing about the person (`applicationBlockers`) - which participant care may override.",
		type: SingleParticipantRef,
		args: {
			id: t.arg.id({ required: true }),
			experience: t.arg
				.string({ description: '`null` clears it.' })
				.validate(applicationFormSchema.shape.experience),
			motivation: t.arg
				.string({ description: '`null` clears it.' })
				.validate(applicationFormSchema.shape.motivation),
			applyForRolesIdList: t.arg.idList({
				description: 'Custom roles of the conference to add to the roles applied for.'
			}),
			unApplyForRolesIdList: t.arg.idList({
				description: 'Roles to take off the roles applied for.'
			}),
			applied: t.arg.boolean({
				description: 'Sends the application (true) or takes it back (false).'
			})
		},
		resolve: async (query, _root, args, ctx) => {
			const { conferenceId } = await assertCanUpdateSingleParticipant({ ctx, id: args.id });
			await updateSingleParticipantApplication({
				...args,
				byParticipantCare: await byParticipantCareOf({ ctx, conferenceId })
			});

			return db.query.singleParticipant
				.findFirst(query(await readableSingleParticipant({ ctx, id: args.id })))
				.then(assertFindFirstExists);
		}
	}),

	deleteSingleParticipant: t.field({
		description:
			"Withdraws a single participant's registration: the participant until it is sent in, participant care at any time.",
		type: 'Boolean',
		args: { id: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => {
			await deleteIfAllowed({ ctx, table: 'singleParticipant', id: args.id });
			singleParticipantPubsub.removed();

			return true;
		}
	}),

	createAppliedSingleParticipant: t.drizzleField({
		description:
			'Participant care placing a user straight into a custom role as a single participant, bypassing the application. A registration of the user without a role (a rejected application, e.g. of someone seated from the waiting list) is cleared first; a user whose registration holds a role, a supervisor or a team member is refused with CONFLICT.',
		type: SingleParticipantRef,
		args: {
			userId: t.arg.id({ required: true }),
			conferenceId: t.arg.id({ required: true }),
			roleId: t.arg.id({ required: true, description: 'A custom role of the conference.' })
		},
		resolve: async (query, _root, args, ctx) => {
			await assertCanCreateAppliedSingleParticipant({ ctx, conferenceId: args.conferenceId });
			const id = await createAssignedSingleParticipant(args);

			return db.query.singleParticipant
				.findFirst(query(await readableSingleParticipant({ ctx, id })))
				.then(assertFindFirstExists);
		}
	})
}));
