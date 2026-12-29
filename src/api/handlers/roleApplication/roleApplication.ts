import { mutationField, implementObject, implementQuery } from '#api/rumble';
import { appendRoleApplication, removeRoleApplication, swapRanks } from './roleApplicationService';
import {
	assertCanCreateRoleApplication,
	assertCanDeleteRoleApplication,
	assertCanSwapRoleApplicationRanks,
	registerRoleApplicationAbilities
} from './roleApplicationPermissions';

registerRoleApplicationAbilities();

const RoleApplicationRef = implementObject({ table: 'roleApplication' });
implementQuery({ table: 'roleApplication' });

mutationField('createRoleApplication', {
	description:
		"Adds a role at the end of the delegation's wishes: the head delegate until the delegation has applied, or participant care. A role the delegation already wishes for answers CONFLICT, one with fewer seats than the delegation has members INVALID_INPUT.",
	type: RoleApplicationRef,
	args: {
		delegationId: 'ID',
		roleId: {
			type: 'ID',
			description: "A nation or non-state actor of the delegation's conference."
		}
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanCreateRoleApplication({ ctx, args });
		const id = await appendRoleApplication(args);

		return id;
	}
});

mutationField('deleteRoleApplication', {
	description: "Removes a wish from the delegation's ranking and closes the gap it leaves.",
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const application = await assertCanDeleteRoleApplication({ ctx, id: args.id });
		await removeRoleApplication(application);
		return true;
	}
});

mutationField('swapRoleApplicationRanks', {
	description: 'Swaps the ranks of two wishes of the same delegation, answering with both.',
	type: [RoleApplicationRef],
	args: { firstRoleApplicationId: 'ID', secondRoleApplicationId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		const { first, second } = await assertCanSwapRoleApplicationRanks({
			ctx,
			firstId: args.firstRoleApplicationId,
			secondId: args.secondRoleApplicationId
		});
		await swapRanks({ first, second });

		return ctx.guarded.roleApplication.findMany({ where: { id: { in: [first.id, second.id] } } });
	}
});
