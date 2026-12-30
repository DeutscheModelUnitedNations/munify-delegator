import { toDate } from '#api/services/argSchemas';
import { mutationField, implementObject, implementQuery } from '#api/rumble';
import { db, schema } from '#api/db/db';
import {
	assertCanCreateCalendarDay,
	assertCanManageCalendarDay,
	registerCalendarDayAbilities
} from './calendarDayPermissions';
import { assertFirstEntryExists } from '#api/services/rows';
import { calendarDayPubsub } from '#api/pubsub';
import { updateIfAllowed } from '#api/services/authHelper/utils';
import { deleteCalendarDay } from './calendarDayService';
import { mcpTool } from '#api/mcp/mcpTool';

registerCalendarDayAbilities();

const CalendarDayRef = implementObject({ table: 'calendarDay' });
implementQuery({ table: 'calendarDay' });
mutationField('createCalendarDay', {
	description: "Adds an empty day to the conference's schedule.",
	type: CalendarDayRef,
	args: { conferenceId: 'ID', name: 'String', date: 'Date' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanCreateCalendarDay({ ctx, conferenceId: args.conferenceId });

		const created = await db
			.insert(schema.calendarDay)
			.values({
				conferenceId: args.conferenceId,
				name: args.name,
				date: toDate(args.date)
			})
			.returning()
			.then(assertFirstEntryExists);

		calendarDayPubsub.created();

		return created.id;
	}
});

mcpTool({ mutation: 'createCalendarDay', textArguments: ['name'] });

mutationField('updateCalendarDay', {
	description: 'Changes the given fields of a schedule day; the others stay as they are.',
	type: CalendarDayRef,
	args: {
		id: 'ID',
		name: { type: 'String', nullable: true },
		date: { type: 'Date', nullable: true }
	},
	resolve: async ({ args, context: ctx }) => {
		await updateIfAllowed({
			ctx,
			table: 'calendarDay',
			id: args.id,
			values: {
				name: args.name ?? undefined,
				date: toDate(args.date ?? undefined)
			}
		});

		calendarDayPubsub.updated(args.id);

		return args.id;
	}
});

mcpTool({ mutation: 'updateCalendarDay', textArguments: ['name'] });

mutationField('deleteCalendarDay', {
	description:
		"Deletes a schedule day together with its entries. The tracks are the conference's and stay; they no longer run on it. NOT_FOUND for a day the caller may not manage.",
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanManageCalendarDay({ ctx, calendarDayId: args.id });
		await deleteCalendarDay(args.id);
		return true;
	}
});

mcpTool({ mutation: 'deleteCalendarDay' });
