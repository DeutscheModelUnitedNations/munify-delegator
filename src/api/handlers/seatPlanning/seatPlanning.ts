import { queryField, objectType } from '#api/rumble';
import { loadSeatPlanningAssignments } from './seatPlanningService';
import { assertCanReadSeatPlanning } from './seatPlanningPermissions';

const SeatPlanningCommitteeSeat = objectType('SeatPlanningCommitteeSeat', {
	fields: { committeeId: 'ID', nationAlpha3Code: 'String', memberNames: ['String'] }
});

const SeatPlanningAssignedRole = objectType('SeatPlanningAssignedRole', {
	fields: {
		roleId: 'ID',
		nationAlpha3Code: {
			type: 'String',
			nullable: true,
			description: 'Set when the role is a nation.'
		},
		memberCount: 'Int'
	}
});

const SeatPlanningAssignments = objectType('SeatPlanningAssignments', {
	description:
		'What the seat planning has to respect: committee seats taken by assigned delegates (locked cells) and the size of every delegation assigned to a role.',
	fields: { committeeSeats: [SeatPlanningCommitteeSeat], roles: [SeatPlanningAssignedRole] }
});

queryField('seatPlanningAssignments', {
	description:
		'The assignments the seat planning works around. Answered here rather than through the delegations, since the content lead plans seats without reading the participants: all it learns is who blocks a seat, and how many members each assigned delegation has. Not live: the seat planning never changes assignments, so they only move when the assignment workflow runs elsewhere, and the page picks that up on its next load.',
	type: SeatPlanningAssignments,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadSeatPlanning({ ctx, conferenceId: args.conferenceId });

		return loadSeatPlanningAssignments(args.conferenceId);
	}
});
