import { validated } from '#api/services/argSchemas';
import { mutationField, implementObject, implementQuery } from '#api/rumble';
import {
	assertCanCreatePlace,
	assertCanDeletePlace,
	assertCanUpdatePlace,
	registerPlaceAbilities
} from './placePermissions';
import { createPlace, deletePlace, updatePlace } from './placeService';
import { latitudeSchema, longitudeSchema } from './placeRules';
import { webAddressSchema } from '#lib/schemata/webAddress';
import { mcpTool } from '#api/mcp/mcpTool';

registerPlaceAbilities();

const PlaceRef = implementObject({ table: 'place' });
implementQuery({ table: 'place' });

/** Everything about a place but its name, each optional. */
const placeDetailArgs = {
	address: { type: 'String', nullable: true },
	latitude: { type: 'Float', nullable: true, description: 'Degrees, -90 to 90.' },
	longitude: { type: 'Float', nullable: true, description: 'Degrees, -180 to 180.' },
	directions: { type: 'String', nullable: true },
	info: { type: 'String', nullable: true },
	websiteUrl: { type: 'String', nullable: true, description: 'An http(s) address.' },
	sitePlanFileId: {
		type: 'ID',
		nullable: true,
		description:
			'A file uploaded through `requestFileUpload` for the site plan of a place of this conference.'
	}
} as const;

const detailSchemas = {
	latitude: latitudeSchema,
	longitude: longitudeSchema,
	websiteUrl: webAddressSchema
};

mutationField('createPlace', {
	description:
		"Adds a place (a venue) the conference's schedule entries can name. A name another place of the conference has is refused with CONFLICT.",
	type: PlaceRef,
	args: { conferenceId: 'ID', name: 'String', ...placeDetailArgs },
	resolve: async ({ args: sent, context: ctx }) => {
		const { conferenceId, name, ...details } = validated({ args: sent, each: detailSchemas });
		await assertCanCreatePlace({
			ctx,
			conferenceId,
			sitePlanFileId: details.sitePlanFileId
		});
		const id = await createPlace({ conferenceId, name, details });

		return id;
	}
});

mcpTool({
	mutation: 'createPlace',
	textArguments: ['name', 'address', 'directions', 'info', 'websiteUrl']
});

mutationField('updatePlace', {
	description:
		'Changes the given fields of a place; left out keeps a field, `null` clears all but the name. A name another place of the conference has is refused with CONFLICT.',
	type: PlaceRef,
	args: { id: 'ID', name: { type: 'String', nullable: true }, ...placeDetailArgs },
	resolve: async ({ args: sent, context: ctx }) => {
		const { id, name, ...details } = validated({ args: sent, each: detailSchemas });
		await assertCanUpdatePlace({ ctx, id, sitePlanFileId: details.sitePlanFileId });
		await updatePlace({ id, name, details });

		return id;
	}
});

mcpTool({
	mutation: 'updatePlace',
	textArguments: ['name', 'address', 'directions', 'info', 'websiteUrl']
});

mutationField('deletePlace', {
	description: 'Deletes a place; schedule entries at it stay, without a place.',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanDeletePlace({ ctx, id: args.id });
		await deletePlace(args.id);
		return true;
	}
});

mcpTool({ mutation: 'deletePlace' });
