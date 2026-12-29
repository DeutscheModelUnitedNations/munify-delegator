import { validated } from '#api/services/argSchemas';
import { mutationField, liveQueryField, implementObject } from '#api/rumble';
import {
	assertCanManageConferenceSeries,
	registerConferenceSeriesAbilities
} from './conferenceSeriesPermissions';
import {
	createConferenceSeries,
	deleteConferenceSeries,
	seriesNameSchema,
	updateConferenceSeries
} from './conferenceSeriesService';

registerConferenceSeriesAbilities();

const ConferenceSeriesRef = implementObject({
	table: 'conferenceSeries',
	refName: 'ConferenceSeries'
});

liveQueryField(['conferenceSeries'])('conferenceSeriesList', {
	description:
		'The conference series (MUN-SH, MUNBW) by name: guide pages shared beyond one conference reach the conferences of a series.',
	type: [ConferenceSeriesRef],
	resolve: async ({ context: ctx }) =>
		ctx.guarded.conferenceSeries.findMany({
			orderBy: { name: 'asc' }
		})
});

mutationField('createConferenceSeries', {
	description: 'Adds a conference series. System admins only (FORBIDDEN otherwise).',
	type: ConferenceSeriesRef,
	args: { name: 'String', abbreviation: 'String' },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { name: seriesNameSchema, abbreviation: seriesNameSchema }
		});
		assertCanManageConferenceSeries(ctx);
		const id = await createConferenceSeries(args);
		return id;
	}
});

mutationField('updateConferenceSeries', {
	description:
		'Renames a conference series; left out keeps a field. System admins only (FORBIDDEN otherwise).',
	type: ConferenceSeriesRef,
	args: {
		id: 'ID',
		name: { type: 'String', nullable: true },
		abbreviation: { type: 'String', nullable: true }
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { name: seriesNameSchema.nullish(), abbreviation: seriesNameSchema.nullish() }
		});
		assertCanManageConferenceSeries(ctx);
		await updateConferenceSeries(args);
		return args.id;
	}
});

mutationField('deleteConferenceSeries', {
	description:
		'Deletes a conference series no conference and no guide page belongs to (CONFLICT otherwise). System admins only (FORBIDDEN otherwise).',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		assertCanManageConferenceSeries(ctx);
		await deleteConferenceSeries(args.id);
		return true;
	}
});
