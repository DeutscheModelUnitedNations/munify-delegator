import { validated } from '#api/services/argSchemas';
import {
	queryField,
	mutationField,
	implementObject,
	implementQuery,
	implementCount,
	objectType
} from '#api/rumble';
import { applicationFormSchema } from '#lib/schemata/applicationForm';
import { applicationArgs, applicationArgSchemas } from '#api/services/registration/applicationArgs';
import {
	createDelegationWithHead,
	deleteDelegation,
	previewDelegationByEntryCode,
	updateDelegationDetails
} from './delegationService';
import {
	assertCanDeleteDelegation,
	assertCanUpdateDelegation,
	registerDelegationAbilities
} from './delegationPermissions';
import { codeGuessLimiter } from '#api/services/codeGuessLimit';
import { byParticipantCareOf } from '#api/services/authHelper/rules';
import {
	APPLICATION_BLOCKERS_DESCRIPTION,
	ApplicationBlockerRef,
	resolveApplicationBlockers
} from '#api/handlers/plausibility/plausibility';
import { delegationApplicationPeople } from '#api/services/registration/applicationReadiness';

registerDelegationAbilities();

const DelegationRef = implementObject({
	table: 'delegation',
	fields: (t) => ({
		applicationBlockers: t.field({
			type: [ApplicationBlockerRef],
			description: APPLICATION_BLOCKERS_DESCRIPTION,
			resolve: resolveApplicationBlockers((delegationId) =>
				delegationApplicationPeople({ delegationId })
			)
		})
	})
});
implementQuery({ table: 'delegation' });
implementCount({ table: 'delegation' });
mutationField('createDelegation', {
	description:
		'Creates a delegation with the caller as its head delegate, who names their own school. Refused with CONFLICT outside the registration window or when the caller already takes part in the conference.',
	type: DelegationRef,
	args: { conferenceId: 'ID', ...applicationArgs },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: applicationArgSchemas });
		const createdId = await createDelegationWithHead({ userId: ctx.mustBeLoggedIn().sub, args });

		return createdId;
	}
});

mutationField('updateDelegation', {
	description:
		'Changes a delegation in one go; arguments left out stay as they are. Anything refused leaves the delegation as it was. Applying needs enough members, role applications, both texts and members the plausibility checks find nothing about (`applicationBlockers`; CONFLICT otherwise), which participant care may override; applicants withdraw only while the conference takes registrations, participant care at any stage.',
	type: DelegationRef,
	args: {
		id: 'ID',
		applied: {
			type: 'Boolean',
			nullable: true,
			description: 'Sends the application (true) or takes it back (false).'
		},
		resetEntryCode: {
			type: 'Boolean',
			nullable: true,
			description: 'Hands out a new entry code; the old one stops working.'
		},
		newHeadDelegateUserId: {
			type: 'ID',
			nullable: true,
			description: 'Makes this member the head delegate instead of the current one.'
		},
		experience: { type: 'String', nullable: true, description: '`null` clears it.' },
		motivation: { type: 'String', nullable: true, description: '`null` clears it.' }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: {
				experience: applicationFormSchema.shape.experience,
				motivation: applicationFormSchema.shape.motivation
			}
		});
		const delegation = await assertCanUpdateDelegation({ ctx, id: args.id });
		await updateDelegationDetails({
			delegation,
			args,
			byParticipantCare: await byParticipantCareOf({ ctx, conferenceId: delegation.conferenceId })
		});

		return args.id;
	}
});

mutationField('deleteDelegation', {
	description:
		'Deletes a delegation together with its members, role applications and papers. The head delegate may until the delegation has applied, participant care at any time.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await deleteDelegation(await assertCanDeleteDelegation({ ctx, id: args.id }));
		return true;
	}
});

const DelegationPreview = objectType('DelegationPreview', {
	description: 'What the join form shows about a delegation before somebody joins it.',
	fields: {
		id: 'String',
		conferenceId: 'String',
		entryCode: 'String',
		headDelegateSchoolId: {
			type: 'String',
			nullable: true,
			description: "The head delegate's own school, which the join form offers the newcomer."
		},
		headDelegateSchoolName: { type: 'String', nullable: true },
		schools: { type: ['String'], description: "The members' own schools, most common first." },
		memberCount: 'Int',
		headDelegateFullName: 'String',
		applied: { type: 'Boolean', description: 'An applied delegation takes nobody new.' },
		conferenceTitle: 'String'
	}
});

queryField('previewDelegation', {
	description:
		"What somebody sees after entering a delegation's entry code, before committing to join. Not ability-filtered: the caller is not a member yet, and knowing the code is the authorisation. A wrong code answers NOT_FOUND; ten of those in ten minutes answer TOO_MANY_ATTEMPTS.",
	type: DelegationPreview,
	args: { conferenceId: 'ID', entryCode: 'String' },
	resolve: async ({ args, context: ctx }) => {
		const caller = ctx.mustBeLoggedIn().sub;

		return codeGuessLimiter.attempt({
			key: caller,
			run: () =>
				previewDelegationByEntryCode({
					conferenceId: args.conferenceId,
					entryCode: args.entryCode
				})
		});
	}
});
