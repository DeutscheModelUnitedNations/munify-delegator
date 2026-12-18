import { client } from '#lib/api/rumbleClient/client';
import { assignmentMutation, roleArgs, type GroupMove } from './boardState';
import type { AssignmentGroup, Target } from '#lib/assignment/state';
import { succeeded } from './toastError';

type Mutation = NonNullable<ReturnType<typeof assignmentMutation>>;

function planRole({ mutation, role }: { mutation: Mutation; role: ReturnType<typeof roleArgs> }) {
	return mutation.kind === 'unit'
		? client.mutate.assignAssignmentUnit({ __args: { unitId: mutation.unitId, ...role } })
		: client.mutate.assignDelegation({ __args: { delegationId: mutation.delegationId, ...role } });
}

/**
 * Plans a role for a group, or takes it away (`target` null); see `assignmentMutation`. Whether it
 * worked: a failure has been shown already.
 */
export async function assignGroup({
	group,
	target = null
}: {
	group: AssignmentGroup;
	target?: Target | null;
}) {
	const mutation = assignmentMutation(group);
	if (!mutation) return false;
	return succeeded(planRole({ mutation, role: roleArgs(target) }));
}

/** A move as `assignGroups` takes it: the group's delegation or unit and its new role. */
function moveArgs({ group, target }: GroupMove) {
	const mutation = assignmentMutation(group);
	if (!mutation) return undefined;
	const role = roleArgs(target);
	return mutation.kind === 'unit'
		? { unitId: mutation.unitId, ...role }
		: { delegationId: mutation.delegationId, ...role };
}

/**
 * Plans roles for several groups in one change, as a swap needs: either all of them move or none.
 * Whether it worked: a failure has been shown already.
 */
export async function assignGroups(moves: readonly GroupMove[]) {
	const args = moves.map(moveArgs);
	if (args.some((move) => !move)) return false;
	return succeeded(
		client.mutate.assignGroups({ __args: { moves: args.flatMap((move) => move ?? []) } })
	);
}
