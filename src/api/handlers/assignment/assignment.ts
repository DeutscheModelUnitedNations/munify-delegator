import { validated } from '#api/services/argSchemas';
import {
	mutationField,
	implementObject,
	implementQuery,
	implementCount,
	inputType,
	databaseEnum,
	type ApiContext
} from '#api/rumble';
import { updateConference } from '#api/handlers/conference/conferenceService';
import { applyAssignmentDraft } from './applyDraft';
import {
	assertCanAssignDelegation,
	assertCanAssignSingleParticipant,
	assertCanAssignUnit,
	assertCanMoveGroup,
	assertCanPlanAssignment,
	assertCanReviewApplication,
	assertPartsAreOwnMembers,
	registerAssignmentAbilities
} from './assignmentPermissions';
import {
	autoAssignArgsSchema,
	autoAssignDelegations,
	autoAssignSingleParticipants,
	convertSingleParticipant,
	discardAssignmentDraft,
	groupMovesArgsSchema,
	parseSplitParts,
	planGroupMoves,
	planDelegationRole,
	planSingleParticipantRole,
	planUnitRole,
	resetAssignmentSize,
	reviewArgsSchema,
	revertSingleParticipantConversion,
	splitDelegation,
	undoDelegationSplit,
	upsertAssignmentReview,
	upsertAssignmentWeights
} from './assignmentService';
import { assignmentWeightsArgsSchema } from '#lib/schemata/assignmentWeights';
import { mcpTool } from '#api/mcp/mcpTool';

registerAssignmentAbilities();

/** A resolver making `change` to the draft of a single participant the caller may assign. */
function changeSingleParticipant(
	change: (
		participant: Awaited<ReturnType<typeof assertCanAssignSingleParticipant>>
	) => Promise<unknown>
) {
	return async ({
		args,
		context: ctx
	}: {
		args: { singleParticipantId: string };
		context: ApiContext;
	}) => {
		await change(await assertCanAssignSingleParticipant({ ctx, id: args.singleParticipantId }));
		return true;
	};
}

const AssignmentReviewRef = implementObject({ table: 'assignmentReview' });
implementQuery({ table: 'assignmentReview' });
implementCount({ table: 'assignmentReview' });
implementObject({ table: 'assignmentUnit' });
implementQuery({ table: 'assignmentUnit' });
implementObject({ table: 'assignmentUnitMember' });
implementObject({ table: 'assignmentSingleRole' });
implementQuery({ table: 'assignmentSingleRole' });
const AssignmentWeightsRef = implementObject({ table: 'assignmentWeights' });
implementQuery({ table: 'assignmentWeights' });

const markEffectEnum = databaseEnum('assignmentMarkEffect');
const experienceEffectEnum = databaseEnum('assignmentExperienceEffect');

const AssignmentMoveInput = inputType('AssignmentMoveInput', {
	fields: {
		delegationId: { type: 'ID', nullable: true },
		unitId: { type: 'ID', nullable: true },
		roleId: { type: 'ID', nullable: true }
	}
});

const SplitPartInput = inputType('AssignmentSplitPartInput', { fields: { memberIds: ['ID'] } });

mutationField('upsertAssignmentReview', {
	description:
		"Changes the team's review of one application, creating it on the first change. Fields left out stay as they are; `null` clears the rating, the note or the prioritized role. The prioritized role has to be one of the application's wishes: the automatic distribution treats it as the first.",
	type: AssignmentReviewRef,
	args: {
		delegationId: { type: 'ID', nullable: true },
		singleParticipantId: { type: 'ID', nullable: true },
		evaluation: { type: 'Float', nullable: true },
		flagged: { type: 'Boolean', nullable: true },
		disqualified: { type: 'Boolean', nullable: true },
		required: { type: 'Boolean', nullable: true },
		prioritizedRoleId: { type: 'ID', nullable: true },
		note: { type: 'String', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const review = validated({ args: sent, whole: reviewArgsSchema });
		const { conferenceId } = await assertCanReviewApplication({
			ctx,
			application: review.application
		});

		const reviewId = await upsertAssignmentReview({ conferenceId, review });

		return reviewId;
	}
});

mcpTool({ mutation: 'upsertAssignmentReview' });

mutationField('upsertAssignmentWeights', {
	description:
		'Changes the given weights of the automatic assignment; the others stay as they are.',
	type: AssignmentWeightsRef,
	args: {
		conferenceId: 'ID',
		nullRating: { type: 'Float', nullable: true },
		ratingFactor: { type: 'Float', nullable: true },
		markBonus: { type: 'Float', nullable: true },
		markEffect: { type: markEffectEnum, nullable: true },
		experienceModifier: { type: 'Float', nullable: true },
		experienceEffect: { type: experienceEffectEnum, nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const { conferenceId, ...args } = validated({ args: sent, whole: assignmentWeightsArgsSchema });
		await assertCanPlanAssignment({ ctx, conferenceId });
		// The weights are never null in the table: null leaves one as it is, like undefined.
		const weights = {
			nullRating: args.nullRating ?? undefined,
			ratingFactor: args.ratingFactor ?? undefined,
			markBonus: args.markBonus ?? undefined,
			markEffect: args.markEffect ?? undefined,
			experienceModifier: args.experienceModifier ?? undefined,
			experienceEffect: args.experienceEffect ?? undefined
		};
		const weightsId = await upsertAssignmentWeights({ conferenceId, weights });

		return weightsId;
	}
});

mcpTool({ mutation: 'upsertAssignmentWeights' });

mutationField('assignDelegation', {
	description: 'Plans a nation or non-state actor for a whole delegation; no `roleId` plans none.',
	type: 'Boolean',
	args: { delegationId: 'ID', roleId: { type: 'ID', nullable: true } },
	resolve: async ({ args, context: ctx }) => {
		const delegation = await assertCanAssignDelegation({ ctx, id: args.delegationId });
		const roleId = args.roleId || null;
		await planDelegationRole({ delegation, roleId });
		return true;
	}
});

mcpTool({ mutation: 'assignDelegation' });

mutationField('assignAssignmentUnit', {
	description: 'Plans a role for one part of a split delegation or a converted single participant.',
	type: 'Boolean',
	args: { unitId: 'ID', roleId: { type: 'ID', nullable: true } },
	resolve: async ({ args, context: ctx }) => {
		const unit = await assertCanAssignUnit({ ctx, unitId: args.unitId });
		const roleId = args.roleId || null;
		await planUnitRole({ unitId: unit.id, roleId });
		return true;
	}
});

mcpTool({ mutation: 'assignAssignmentUnit' });

mutationField('assignGroups', {
	description:
		'Plans roles for several groups at once, each a whole delegation (`delegationId`) or a part of a split delegation or a converted single participant (`unitId`); no `roleId` plans none. All or nothing: two groups swap their roles without one role ever holding both.',
	type: 'Boolean',
	args: { moves: [AssignmentMoveInput] },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: groupMovesArgsSchema });
		const moves = await Promise.all(args.moves.map((move) => assertCanMoveGroup({ ctx, move })));
		await planGroupMoves(moves);
		return true;
	}
});

mcpTool({ mutation: 'assignGroups' });

mutationField('splitDelegation', {
	description:
		'Splits a delegation into parts that are assigned separately. Replaces an earlier split.',
	type: 'Boolean',
	args: { delegationId: 'ID', parts: [SplitPartInput] },
	resolve: async ({ args, context: ctx }) => {
		const delegation = await assertCanAssignDelegation({ ctx, id: args.delegationId });
		const parts = parseSplitParts({ parts: args.parts, memberCount: delegation.members.length });
		assertPartsAreOwnMembers({ delegation, parts });
		await splitDelegation({ delegation, parts });
		return true;
	}
});

mcpTool({ mutation: 'splitDelegation' });

mutationField('undoDelegationSplit', {
	description: 'Drops a planned split, so the delegation is planned as a whole again.',
	type: 'Boolean',
	args: { delegationId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const delegation = await assertCanAssignDelegation({ ctx, id: args.delegationId });
		await undoDelegationSplit(delegation.id);
		return true;
	}
});

mcpTool({ mutation: 'undoDelegationSplit' });

mutationField('convertSingleParticipant', {
	description: 'Plans to turn a single participant into a delegation of their own.',
	type: 'Boolean',
	args: { singleParticipantId: 'ID' },
	resolve: changeSingleParticipant(convertSingleParticipant)
});

mcpTool({ mutation: 'convertSingleParticipant' });

mutationField('revertSingleParticipantConversion', {
	description:
		'Drops the plan to turn a single participant into a delegation, with any role planned for it.',
	type: 'Boolean',
	args: { singleParticipantId: 'ID' },
	resolve: changeSingleParticipant(({ id }) => revertSingleParticipantConversion(id))
});

mcpTool({ mutation: 'revertSingleParticipantConversion' });

mutationField('assignSingleParticipantRole', {
	description: 'Plans a custom role for a single participant; no `roleId` plans none.',
	type: 'Boolean',
	args: { singleParticipantId: 'ID', roleId: { type: 'ID', nullable: true } },
	resolve: async ({ args, context: ctx }) => {
		const participant = await assertCanAssignSingleParticipant({
			ctx,
			id: args.singleParticipantId
		});
		const roleId = args.roleId || null;
		await planSingleParticipantRole({ participant, roleId });
		return true;
	}
});

mcpTool({ mutation: 'assignSingleParticipantRole' });

mutationField('autoAssignDelegations', {
	description:
		'Plans roles for the unassigned delegations of `size` members, using only roles with exactly that many free seats. With `seats` larger than `size`, it uses only empty roles of exactly `seats` seats instead, one delegation each, leaving the other seats free (a delegation of three in a nation of four). Returns how many got one.',
	type: 'Int',
	args: { conferenceId: 'ID', size: 'Int', seats: { type: 'Int', nullable: true } },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: autoAssignArgsSchema });
		await assertCanPlanAssignment({ ctx, conferenceId: args.conferenceId });
		const assignedCount = await autoAssignDelegations({
			conferenceId: args.conferenceId,
			size: args.size,
			seats: args.seats ?? undefined
		});
		return assignedCount;
	}
});

mcpTool({ mutation: 'autoAssignDelegations' });

mutationField('autoAssignSingleParticipants', {
	description:
		'Plans a custom role for each single participant without one, among the roles they applied for; roles planned by hand stay. Returns how many got one.',
	type: 'Int',
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanPlanAssignment({ ctx, conferenceId: args.conferenceId });
		const assignedCount = await autoAssignSingleParticipants(args.conferenceId);
		return assignedCount;
	}
});

mcpTool({ mutation: 'autoAssignSingleParticipants' });

mutationField('resetAssignmentSize', {
	description: 'Unplans every role with `seats` seats, so they can be assigned anew.',
	type: 'Boolean',
	args: { conferenceId: 'ID', seats: 'Int' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanPlanAssignment({ ctx, conferenceId: args.conferenceId });
		await resetAssignmentSize(args);
		return true;
	}
});

mcpTool({ mutation: 'resetAssignmentSize' });

mutationField('discardAssignmentDraft', {
	description: 'Deletes the draft. Ratings and weights stay.',
	type: 'Boolean',
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanPlanAssignment({ ctx, conferenceId: args.conferenceId });
		await discardAssignmentDraft(args.conferenceId);
		return true;
	}
});

mcpTool({ mutation: 'discardAssignmentDraft' });

mutationField('applyAssignment', {
	description:
		'Writes the draft into the registrations, or refuses while it has problems. Participants see the result only once it is released.',
	type: 'Boolean',
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanPlanAssignment({ ctx, conferenceId: args.conferenceId });
		await applyAssignmentDraft(args.conferenceId);
		return true;
	}
});

mutationField('setAssignmentReleased', {
	description:
		'Shows participants their roles, or hides them again. Sends nothing: the result mails are sent from the e-mail page, or by the job where they are switched to automatic.',
	type: 'Boolean',
	args: { conferenceId: 'ID', released: 'Boolean' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanPlanAssignment({ ctx, conferenceId: args.conferenceId });
		await updateConference({ id: args.conferenceId, assignmentReleased: args.released });
		return true;
	}
});
