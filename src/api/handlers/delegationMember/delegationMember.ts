import { validated } from '#api/services/argSchemas';
import {
	mutationField,
	implementObject,
	implementQuery,
	implementCount,
	inputType
} from '#api/rumble';
import { schoolNameSchema } from '#lib/schemata/schoolChoice';
import {
	assignCommittees,
	joinDelegationByEntryCode,
	moveMemberToCommittee,
	placeUserInAssignedDelegation,
	removeDelegationMember,
	switchSeats
} from './delegationMemberService';
import {
	assertCanAssignCommittees,
	assertCanCreateAppliedDelegationMember,
	assertCanDeleteDelegationMember,
	assertCanMoveDelegationMemberToCommittee,
	assertCanSwitchDelegationMemberSeats,
	registerDelegationMemberAbilities
} from './delegationMemberPermissions';
import { codeGuessLimiter } from '#api/services/codeGuessLimit';
import { mcpTool } from '#api/mcp/mcpTool';

registerDelegationMemberAbilities();

const DelegationMemberRef = implementObject({ table: 'delegationMember' });
implementQuery({ table: 'delegationMember' });
implementCount({ table: 'delegationMember' });

const CommitteeAssignmentInput = inputType('CommitteeAssignmentInput', {
	fields: {
		delegationMemberId: 'ID',
		committeeId: {
			type: 'ID',
			nullable: true,
			description: "Null clears the delegate's committee."
		}
	}
});

mutationField('createDelegationMember', {
	description:
		"Joins the caller to a delegation by its entry code, with the newcomer's own school. A wrong code answers NOT_FOUND (ten in ten minutes: TOO_MANY_ATTEMPTS); outside the registration window, an applied delegation or a caller already in the conference answer CONFLICT.",
	type: DelegationMemberRef,
	args: {
		conferenceId: 'ID',
		entryCode: 'String',
		schoolId: {
			type: 'ID',
			nullable: true,
			description:
				"An existing school as the newcomer's own; neither school argument keeps the one they have."
		},
		schoolName: {
			type: 'String',
			nullable: true,
			description: 'The name of a school to find (ignoring case and spacing) or create.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { schoolName: schoolNameSchema } });
		const caller = ctx.mustBeLoggedIn().sub;
		const createdId = await codeGuessLimiter.attempt({
			key: caller,
			run: () =>
				joinDelegationByEntryCode({
					userId: caller,
					conferenceId: args.conferenceId,
					entryCode: args.entryCode,
					school: { schoolId: args.schoolId, schoolName: args.schoolName }
				})
		});

		return createdId;
	}
});

mutationField('deleteDelegationMember', {
	description:
		'Removes a delegate: the member themselves or their head delegate until the delegation has applied, participant care at any time. If the head delegate leaves, another member is promoted; if nobody is left, the delegation itself goes.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanDeleteDelegationMember({ ctx, id: args.id });
		await removeDelegationMember(args.id);
		return true;
	}
});

mutationField('createAppliedDelegationMember', {
	description:
		"Participant care placing a user straight into the delegation holding a role, bypassing the application. The user's delegation membership or single registration in the conference is cleared first; a supervisor or team member is refused with CONFLICT, as is a role with no seat left or a committee that already seats as many of the delegation as it may. The delegation is created for the role if none holds it yet.",
	type: DelegationMemberRef,
	args: {
		userId: 'ID',
		conferenceId: 'ID',
		assignedRoleId: { type: 'ID', description: 'A nation or non-state actor of the conference.' },
		assignedCommitteeId: {
			type: 'ID',
			nullable: true,
			description: 'A committee of the conference that seats the role; left out seats nowhere.'
		}
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanCreateAppliedDelegationMember({ ctx, args });
		const memberId = await placeUserInAssignedDelegation(args);

		return memberId;
	}
});

mutationField('updateDelegationMemberCommittee', {
	description:
		"Moves a delegate into a committee that seats their delegation's role. When the committee is already full for the delegation, participant care displaces the longest-untouched occupant into the seat this member leaves; a head delegate is refused with CONFLICT.",
	type: DelegationMemberRef,
	args: { id: 'ID', assignedCommitteeId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const move = await assertCanMoveDelegationMemberToCommittee({
			ctx,
			id: args.id,
			assignedCommitteeId: args.assignedCommitteeId
		});
		await moveMemberToCommittee(move);

		return args.id;
	}
});

mcpTool({ mutation: 'updateDelegationMemberCommittee' });

mutationField('assignCommitteesToDelegationMembers', {
	description:
		"Applies a committee assignment in one go: the head delegate's committee assignment page, or the delegation modal clearing its members' committees (a null committee). Every committee has to be the conference's and seat the member's delegation; one pairing refused, or a committee left with more of a delegation than it seats (CONFLICT), rolls the whole batch back. Answers with the members it seated.",
	type: [DelegationMemberRef],
	args: { conferenceId: 'ID', assignments: [CommitteeAssignmentInput] },
	resolve: async ({ args, context: ctx }) => {
		await assertCanAssignCommittees({
			ctx,
			conferenceId: args.conferenceId,
			assignments: args.assignments
		});
		const memberIds = await assignCommittees(args.assignments);

		return memberIds;
	}
});

mcpTool({ mutation: 'assignCommitteesToDelegationMembers' });

mutationField('switchDelegationMemberSeats', {
	description:
		'Swaps the seats (delegation and committee) of two delegates, or moves one into a free seat of a role. Head delegates stay with the seat unless `headDelegateMemberIds` chooses them; every delegation keeps exactly one. A taken seat or a concurrent switch answers CONFLICT. Answers with the members moved.',
	type: [DelegationMemberRef],
	args: {
		conferenceId: 'ID',
		memberId: 'ID',
		otherMemberId: {
			type: 'ID',
			nullable: true,
			description: 'Swap with this member; leave out to move into a free seat instead.'
		},
		targetRoleId: {
			type: 'ID',
			nullable: true,
			description: 'Move into a free seat of this role, instead of swapping.'
		},
		targetCommitteeId: {
			type: 'ID',
			nullable: true,
			description: "The committee of the free seat, for a nation's role."
		},
		headDelegateMemberIds: {
			type: ['ID'],
			nullable: true,
			description:
				'The head delegates of the delegations involved after the switch; left out keeps the defaults.'
		}
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanSwitchDelegationMemberSeats({ ctx, args });
		const memberIds = await switchSeats(args);

		return memberIds;
	}
});

mcpTool({ mutation: 'switchDelegationMemberSeats' });
