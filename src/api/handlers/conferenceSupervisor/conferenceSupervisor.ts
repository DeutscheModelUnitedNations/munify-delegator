import { validated } from '#api/services/argSchemas';
import {
	queryField,
	mutationField,
	implementObject,
	implementQuery,
	implementCount,
	objectType
} from '#api/rumble';
import { schoolNameSchema } from '#lib/schemata/schoolChoice';
import { db } from '#api/db/db';
import {
	connectParticipantToSupervisor,
	disconnectParticipantFromSupervisor,
	findSupervisorByConnectionCode,
	makeDelegationMemberSupervisor,
	previewSupervisorByCode,
	registerSupervisor,
	updateConferenceSupervisor
} from './conferenceSupervisorService';
import {
	assertCanBeSupervised,
	assertCanConnectToConferenceSupervisor,
	assertCanCreateConferenceSupervisor,
	assertCanDisconnectFromConferenceSupervisor,
	assertCanMakeDelegationMemberSupervisor,
	assertCanPreviewConferenceSupervisor,
	assertCanRotateSupervisorConnectionCode,
	registerConferenceSupervisorAbilities
} from './conferenceSupervisorPermissions';
import { codeGuessLimiter } from '#api/services/codeGuessLimit';
import { assertFindFirstExists } from '#api/services/rows';
import { assertAllowed } from '#api/services/authHelper/utils';
import {
	supervisorApplicationPeople,
	supervisorSignupOpen
} from '#api/services/registration/applicationReadiness';
import {
	APPLICATION_BLOCKERS_DESCRIPTION,
	ApplicationBlockerRef,
	resolveApplicationBlockers
} from '#api/handlers/plausibility/plausibility';
import { byParticipantCareOf } from '#api/services/authHelper/rules';

registerConferenceSupervisorAbilities();

const ConferenceSupervisorRef = implementObject({
	table: 'conferenceSupervisor',
	fields: (t) => ({
		applicationBlockers: t.field({
			type: [ApplicationBlockerRef],
			description: `${APPLICATION_BLOCKERS_DESCRIPTION} For a supervisor, sending is confirming they attend in person (\`plansOwnAttendenceAtConference\`), judged by \`supervisorMinAge\`.`,
			resolve: resolveApplicationBlockers((supervisorId) =>
				supervisorApplicationPeople({ supervisorId })
			)
		})
	})
});
implementQuery({ table: 'conferenceSupervisor' });
implementCount({ table: 'conferenceSupervisor' });

queryField('supervisorSignupOpen', {
	description:
		'Whether supervisors may sign themselves up to the conference right now: in every stage until it is over. Readable by anyone, so the supervisor page can say so to someone who cannot read the conference; it tells nothing else about it. False for an unknown conference.',
	type: 'Boolean',
	args: { conferenceId: 'ID' },
	resolve: ({ args }) => supervisorSignupOpen(args.conferenceId)
});
mutationField('createConferenceSupervisor', {
	description:
		'Registers the caller as a supervisor of the conference, or, with `userId`, participant care registers someone else (in any stage). CONFLICT for a sign-up of their own once the conference is over (any earlier stage takes one), for one of their own attending in person while the plausibility checks find something about them (`applicationBlockers`), or when the person takes part in the conference already or is on its team.',
	type: ConferenceSupervisorRef,
	args: {
		conferenceId: 'ID',
		userId: {
			type: 'ID',
			nullable: true,
			description: 'Somebody else to register; left out registers the caller.'
		},
		plansOwnAttendenceAtConference: {
			type: 'Boolean',
			nullable: true,
			description: 'Whether they attend the conference themselves; true when left out.'
		},
		schoolId: {
			type: 'ID',
			nullable: true,
			description: "An existing school as the supervisor's own; neither school argument for none."
		},
		schoolName: {
			type: 'String',
			nullable: true,
			description: 'The name of a school to find (ignoring case and spacing) or create.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { schoolName: schoolNameSchema } });
		const subject = await assertCanCreateConferenceSupervisor({
			ctx,
			conferenceId: args.conferenceId,
			subjectUserId: args.userId
		});
		const createdId = await registerSupervisor({
			conferenceId: args.conferenceId,
			...subject,
			plansOwnAttendenceAtConference: args.plansOwnAttendenceAtConference,
			schoolId: args.schoolId,
			schoolName: args.schoolName
		});

		return createdId;
	}
});

mutationField('makeDelegationMemberSupervisor', {
	description:
		'Participant care turning a delegate into a supervisor, for someone too old to be a delegate: they leave their delegation (a new head delegate, an empty delegation deleted), keep their part in the conference, are no longer supervised, and supervise everyone left in the delegation. Attending in person.',
	type: ConferenceSupervisorRef,
	args: { delegationMemberId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanMakeDelegationMemberSupervisor({
			ctx,
			delegationMemberId: args.delegationMemberId
		});
		const createdId = await makeDelegationMemberSupervisor(args.delegationMemberId);
		return createdId;
	}
});

mutationField('updateConferenceSupervisor', {
	description:
		'Changes whether the supervisor plans to attend the conference themselves: the supervisor, or participant care. Switching it on is refused with CONFLICT while the plausibility checks find something about them (`applicationBlockers`), unless participant care does it, who may override them; switching it off never is.',
	type: ConferenceSupervisorRef,
	args: { id: 'ID', plansOwnAttendenceAtConference: 'Boolean' },
	resolve: async ({ args, context: ctx }) => {
		await assertAllowed({ ctx, table: 'conferenceSupervisor', action: 'update', id: args.id });
		const supervisor = await db.query.conferenceSupervisor
			.findFirst({
				where: { id: args.id },
				columns: { id: true },
				with: { participant: { columns: { conferenceId: true } } }
			})
			.then(assertFindFirstExists);
		await updateConferenceSupervisor({
			id: args.id,
			plansOwnAttendenceAtConference: args.plansOwnAttendenceAtConference,
			byParticipantCare: await byParticipantCareOf({
				ctx,
				conferenceId: supervisor.participant.conferenceId
			})
		});

		return args.id;
	}
});

mutationField('connectToConferenceSupervisor', {
	description:
		"Puts a delegate or single participant into a supervisor's care by the supervisor's connection code: the caller themselves, or, with `userId`, participant care someone else. A wrong code answers NOT_FOUND (ten in ten minutes: TOO_MANY_ATTEMPTS); a supervisor or team member cannot be supervised (CONFLICT).",
	type: ConferenceSupervisorRef,
	args: {
		conferenceId: 'ID',
		connectionCode: 'String',
		userId: {
			type: 'ID',
			nullable: true,
			description: 'Somebody else to connect; left out connects the caller.'
		}
	},
	resolve: async ({ args, context: ctx }) => {
		const { subjectId } = await assertCanConnectToConferenceSupervisor({
			ctx,
			conferenceId: args.conferenceId,
			subjectUserId: args.userId
		});
		const supervisor = await codeGuessLimiter.attempt({
			key: ctx.mustBeLoggedIn().sub,
			run: () =>
				findSupervisorByConnectionCode({
					conferenceId: args.conferenceId,
					connectionCode: args.connectionCode
				})
		});
		const participation = await assertCanBeSupervised({
			conferenceId: args.conferenceId,
			subjectId
		});
		await connectParticipantToSupervisor({ supervisorId: supervisor.id, participation });

		return supervisor.id;
	}
});

mutationField('disconnectFromConferenceSupervisor', {
	description:
		'Ends a supervision, so the supervisor no longer looks after the person: the person, the supervisor, or participant care.',
	type: 'Boolean',
	args: { supervisorId: 'ID', userId: { type: 'ID', description: 'The supervised person.' } },
	resolve: async ({ args, context: ctx }) => {
		const { conferenceId } = await assertCanDisconnectFromConferenceSupervisor({
			ctx,
			supervisorId: args.supervisorId,
			subjectId: args.userId
		});
		await disconnectParticipantFromSupervisor({
			supervisorId: args.supervisorId,
			conferenceId,
			subjectId: args.userId
		});
		return true;
	}
});

mutationField('rotateSupervisorConnectionCode', {
	description:
		'Gives the supervisor a new connection code: the supervisor, or participant care. The old one stops working; people already connected stay so.',
	type: ConferenceSupervisorRef,
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const supervisor = await assertCanRotateSupervisorConnectionCode({ ctx, id: args.id });
		await updateConferenceSupervisor({ id: supervisor.id, rotateConnectionCode: true });

		return supervisor.id;
	}
});

const PreviewConferenceSupervisor = objectType('PreviewConferenceSupervisor', {
	description: 'What the connect form shows about the supervisor a connection code names.',
	fields: {
		given_name: { type: 'String', nullable: true },
		family_name: { type: 'String', nullable: true },
		school_name: { type: 'String', nullable: true, description: "The supervisor's own school." },
		school_city: { type: 'String', nullable: true },
		different_school: {
			type: 'Boolean',
			description:
				"Whether the supervisor's school is another than the caller's own; false while either is unknown."
		}
	}
});

queryField('previewConferenceSupervisor', {
	description:
		'Shows whose supervision a participant is about to accept, before they connect. Like `previewDelegation`, the connection code is the authorisation, but the caller has to take part in the conference already (FORBIDDEN otherwise), so an arbitrary signed-in user cannot probe codes. A wrong code answers NOT_FOUND (ten in ten minutes: TOO_MANY_ATTEMPTS).',
	type: PreviewConferenceSupervisor,
	args: { conferenceId: 'ID', connectionCode: 'String' },
	resolve: async ({ args, context: ctx }) => {
		const { callerId } = await assertCanPreviewConferenceSupervisor({
			ctx,
			conferenceId: args.conferenceId
		});

		return codeGuessLimiter.attempt({
			key: callerId,
			run: () =>
				previewSupervisorByCode({
					conferenceId: args.conferenceId,
					connectionCode: args.connectionCode,
					callerId
				})
		});
	}
});
