import { validated, toDate } from '#api/services/argSchemas';
import { mutationField, implementObject, implementQuery, databaseEnum } from '#api/rumble';
import { iconArgSchema } from '#api/services/iconName';
import { nullToUndefined } from '#api/services/args';
import { createCalendarEntry, updateCalendarEntry } from './calendarEntryService';
import {
	assertCanCreateCalendarEntry,
	assertCanUpdateCalendarEntry,
	registerCalendarEntryAbilities
} from './calendarEntryPermissions';
import { calendarEntryPubsub } from '#api/pubsub';
import { deleteIfAllowed } from '#api/services/authHelper/utils';
import { entryTimesSchema, entryTrackIdsSchema } from './entryRules';
import { mcpTool } from '#api/mcp/mcpTool';

registerCalendarEntryAbilities();

const CalendarEntryRef = implementObject({ table: 'calendarEntry' });
implementQuery({ table: 'calendarEntry' });

const calendarEntryColorEnum = databaseEnum('calendarEntryColor');
const surveyOptionsDescription =
	'Shows the entry only to those who picked one of these survey options of the conference (and to the team).';

mutationField('createCalendarEntry', {
	description:
		"Adds an entry to a schedule day, on the given tracks of the day. An entry ending before it starts, without a track, or naming a track, place or survey option that is not the day's conference's is refused with INVALID_INPUT.",
	type: CalendarEntryRef,
	args: {
		calendarDayId: 'ID',
		name: 'String',
		startTime: 'DateTime',
		endTime: 'DateTime',
		description: { type: 'String', nullable: true },
		icon: {
			type: 'String',
			nullable: true,
			description: 'A Phosphor icon name (such as `gavel`); empty shows none.'
		},
		color: { type: calendarEntryColorEnum, nullable: true },
		room: { type: 'String', nullable: true },
		calendarTrackIds: { type: ['ID'], description: 'Tracks of the day; at least one.' },
		placeId: { type: 'ID', nullable: true },
		surveyOptionIds: { type: ['ID'], nullable: true, description: surveyOptionsDescription }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { icon: iconArgSchema, calendarTrackIds: entryTrackIdsSchema },
			whole: entryTimesSchema
		});
		await assertCanCreateCalendarEntry({ ctx, calendarDayId: args.calendarDayId });

		const createdId = await createCalendarEntry({
			values: {
				calendarDayId: args.calendarDayId,
				name: args.name,
				startTime: args.startTime,
				endTime: args.endTime,
				description: nullToUndefined(args.description),
				icon: nullToUndefined(args.icon),
				color: nullToUndefined(args.color),
				room: nullToUndefined(args.room),
				placeId: nullToUndefined(args.placeId)
			},
			trackIds: args.calendarTrackIds,
			surveyOptionIds: args.surveyOptionIds
		});

		return createdId;
	}
});

mcpTool({
	mutation: 'createCalendarEntry',
	textArguments: ['name', 'description', 'room', 'icon']
});

mutationField('updateCalendarEntry', {
	description:
		"Changes the given fields of a schedule entry; left out keeps a field, `null` clears a nullable one. An entry ending before it starts as written, an empty track list, or a day, track, place or survey option that is not the entry's conference's is refused with INVALID_INPUT; moving to another day keeps the tracks only if that day has them too.",
	type: CalendarEntryRef,
	args: {
		id: 'ID',
		name: { type: 'String', nullable: true },
		startTime: { type: 'DateTime', nullable: true },
		endTime: { type: 'DateTime', nullable: true },
		description: { type: 'String', nullable: true },
		icon: {
			type: 'String',
			nullable: true,
			description: 'A Phosphor icon name (such as `gavel`); empty shows none.'
		},
		color: { type: calendarEntryColorEnum, nullable: true },
		room: { type: 'String', nullable: true },
		calendarDayId: { type: 'ID', nullable: true },
		calendarTrackIds: {
			type: ['ID'],
			nullable: true,
			description: 'Replaces the tracks; left out keeps them.'
		},
		placeId: { type: 'ID', nullable: true },
		surveyOptionIds: {
			type: ['ID'],
			nullable: true,
			description: `${surveyOptionsDescription} Left out keeps them, an empty list shows the entry to everybody again.`
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { icon: iconArgSchema, calendarTrackIds: entryTrackIdsSchema.nullish() }
		});
		await assertCanUpdateCalendarEntry({ ctx, id: args.id });

		await updateCalendarEntry({
			id: args.id,
			// Left out leaves a column alone, `null` clears it; non-null columns ignore `null`.
			values: {
				name: nullToUndefined(args.name),
				startTime: toDate(nullToUndefined(args.startTime)),
				endTime: toDate(nullToUndefined(args.endTime)),
				color: nullToUndefined(args.color),
				calendarDayId: nullToUndefined(args.calendarDayId),
				description: args.description,
				icon: args.icon,
				room: args.room,
				placeId: args.placeId
			},
			trackIds: args.calendarTrackIds,
			surveyOptionIds: args.surveyOptionIds
		});

		return args.id;
	}
});

mcpTool({
	mutation: 'updateCalendarEntry',
	textArguments: ['name', 'description', 'room', 'icon']
});

mutationField('deleteCalendarEntry', {
	description: 'Deletes a schedule entry.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await deleteIfAllowed({ ctx, table: 'calendarEntry', id: args.id });
		calendarEntryPubsub.removed();

		return true;
	}
});

mcpTool({ mutation: 'deleteCalendarEntry' });
