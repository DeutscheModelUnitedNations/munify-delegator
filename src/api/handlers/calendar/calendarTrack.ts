import { mutationField, implementObject, implementQuery } from '#api/rumble';
import {
	assertCanCreateCalendarTrack,
	assertCanDeleteCalendarTrack,
	assertCanUpdateCalendarTrack,
	registerCalendarTrackAbilities
} from './calendarTrackPermissions';
import {
	createCalendarTrack,
	deleteCalendarTrack,
	setCalendarTrackOnDay,
	updateCalendarTrack
} from './calendarTrackService';
import { mcpTool } from '#api/mcp/mcpTool';

registerCalendarTrackAbilities();

const CalendarTrackRef = implementObject({ table: 'calendarTrack' });
implementQuery({ table: 'calendarTrack' });
const committeesDescription = 'The committees whose members the track is for.';
const rolesDescription =
	'The roles (nations, non-state actors, custom roles) whose holders it is for.';

mutationField('createCalendarTrack', {
	description:
		'Adds a track, a parallel strand of the programme, to the conference, running on the given days and meant for the given committees and roles. A name another track of the conference has is refused with CONFLICT; a day, committee or role of another conference with INVALID_INPUT.',
	type: CalendarTrackRef,
	args: {
		conferenceId: 'ID',
		name: 'String',
		description: { type: 'String', nullable: true },
		sortOrder: { type: 'Int', description: 'Where the track goes among the others.' },
		calendarDayIds: { type: ['ID'], nullable: true, description: 'The days it runs on.' },
		committeeIds: { type: ['ID'], nullable: true, description: committeesDescription },
		conferenceRoleIds: { type: ['ID'], nullable: true, description: rolesDescription }
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanCreateCalendarTrack({ ctx, conferenceId: args.conferenceId });

		const id = await createCalendarTrack({
			values: {
				conferenceId: args.conferenceId,
				name: args.name,
				description: args.description ?? undefined,
				sortOrder: args.sortOrder
			},
			calendarDayIds: args.calendarDayIds ?? [],
			audience: args
		});

		return id;
	}
});

mcpTool({ mutation: 'createCalendarTrack', textArguments: ['name', 'description'] });

mutationField('updateCalendarTrack', {
	description:
		'Changes the given fields of a track; left out or `null` keeps a field, `null` clears the description. Given `committeeIds` / `conferenceRoleIds` replace whom the track is for. A name another track of the conference has is refused with CONFLICT; a committee or role of another conference with INVALID_INPUT.',
	type: CalendarTrackRef,
	args: {
		id: 'ID',
		name: { type: 'String', nullable: true },
		description: { type: 'String', nullable: true },
		sortOrder: { type: 'Int', nullable: true },
		committeeIds: {
			type: ['ID'],
			nullable: true,
			description: `${committeesDescription} Left out keeps them.`
		},
		conferenceRoleIds: {
			type: ['ID'],
			nullable: true,
			description: `${rolesDescription} Left out keeps them.`
		}
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanUpdateCalendarTrack({ ctx, id: args.id });

		// `description` is nullable, so an explicit null clears it.
		await updateCalendarTrack({
			id: args.id,
			values: {
				name: args.name ?? undefined,
				sortOrder: args.sortOrder ?? undefined,
				description: args.description
			},
			audience: args
		});

		return args.id;
	}
});

mcpTool({ mutation: 'updateCalendarTrack', textArguments: ['name', 'description'] });

mutationField('setCalendarTrackOnDay', {
	description:
		"Lets a track run on a day of its conference, or takes it off the day; the day's entries that ran on this track alone go with it. A day of another conference is refused with INVALID_INPUT.",
	type: 'Boolean',
	args: { id: 'ID', calendarDayId: 'ID', runs: 'Boolean' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanUpdateCalendarTrack({ ctx, id: args.id });
		await setCalendarTrackOnDay({
			trackId: args.id,
			calendarDayId: args.calendarDayId,
			runs: args.runs
		});
		return true;
	}
});

mcpTool({ mutation: 'setCalendarTrackOnDay' });

mutationField('deleteCalendarTrack', {
	description:
		'Deletes a track from every day; entries that ran on this track alone go with it, entries on others stay.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanDeleteCalendarTrack({ ctx, id: args.id });
		await deleteCalendarTrack(args.id);
		return true;
	}
});

mcpTool({ mutation: 'deleteCalendarTrack' });
